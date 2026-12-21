import { zones, lanes, nearest, free, route } from "./floor.js";
import * as T from "./three.js";
import { names, surface, W, H, front, labels } from "./labels.js";

export { zones };
const pi = Math.PI,
  V = T.Vector3,
  clamp = T.MathUtils.clamp;
const cube = new T.BoxGeometry(),
  round = new T.CylinderGeometry(0.5, 0.5, 1, 9);
const paper = new T.MeshLambertMaterial(),
  shiny = new T.MeshPhongMaterial({ specular: 0xbbc4c4, shininess: 25 }),
  flat = new T.MeshBasicMaterial();
const green = "#00784b",
  cream = "#fffdf2",
  steel = "#676e73";
function texture(canvas) {
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
// Floor lighting is evaluated against the reflected ceiling, without a second scene pass.
function polishedTile(map) {
  const material = new T.MeshBasicMaterial({ map });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 tileWorld;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `
     #include <project_vertex>
     tileWorld=(modelMatrix*vec4(transformed,1.)).xyz;
   `,
      );
    shader.fragmentShader =
      "varying vec3 tileWorld;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
     vec3 eye=cameraPosition-tileWorld;
     float laneX=abs(mod(tileWorld.x+2.6,5.2)-2.6);
     float side=smoothstep(1.05,2.15,laneX)*(1.-smoothstep(8.6,9.9,abs(tileWorld.z)));
     float fresnel=1.-max(0.,normalize(eye).y);
     vec2 roof=tileWorld.xz-3.88*eye.xz/max(eye.y,.1);
     float rail=abs(abs(mod(roof.x+2.6,5.2)-2.6)-1.6);
     float strip=(1.-smoothstep(.01,.28,rail))*smoothstep(.0,.13,abs(mod(roof.y,2.)-1.));
     strip*=1.-smoothstep(75.,80.,abs(roof.x));
     strip*=1.-smoothstep(13.,16.,abs(roof.y-1.));
     float aisleLight=.91+.085*cos(tileWorld.x*1.208);
     outgoingLight*=aisleLight*(1.-.44*side);
     outgoingLight+=vec3(.92,.99,1.)*(.19*strip+.10*fresnel);
     #include <opaque_fragment>
   `,
      );
  };
  return material;
}
const fruitShape = new T.SphereGeometry(0.5, 8, 5);
const fruitSkin = new T.MeshPhongMaterial({
  specular: 0x49412e,
  shininess: 26,
});
const cork = new T.CylinderGeometry(0.12, 0.48, 1, 9);
const banana = new T.TorusGeometry(0.42, 0.088, 6, 10, 1.98);
const shadeColor = new T.Color();
const colors = [
  [
    /Tomato|Red Apple|Pomegranate|Red Capsicum|Cherries|Strawber|Raspber/,
    "#e72d18",
  ],
  [/Black Grape|Plum|Passion|Brinjal|Blueber|Figs/, "#512c65"],
  [/Dragon|Onion|Beetroot|Red Grape|Lychee/, "#ae2454"],
  [/Carrot|Orange|Pumpkin|Papaya|Grapefruit/, "#ff8015"],
  [/Robusta|Lemon|Corn|Yellow|Golden|Mango|Star Fruit|Jackfruit/, "#ffd12d"],
  [/Garlic|Cauliflower|Mushroom|Radish/, "#fff0c7"],
  [/Ginger|Potato|Yam|Sapota|Brown Coconut|Kiwi/, "#bd854e"],
  [/Pineapple|Muskmelon|Peach/, "#e8a338"],
  [
    /Broccoli|Cucumb|Watermelon|Zucchini|Okra|Avocado|Spinach|Leaves|Beans|Chillies/,
    "#318330",
  ],
];
function produce(name) {
  return colors.find(([pattern]) => pattern.test(name))?.[1] || "#92be33";
}
function coldGlass() {
  const d = surface(256, 384);
  const shine = d.createLinearGradient(0, 0, 256, 118);
  for (const [p, c] of [
    [0, "#bcefff39"],
    [0.25, "#ffffff0a"],
    [0.39, "#ffffff34"],
    [0.4, "#ffffff10"],
    [0.59, "#ffffff08"],
    [0.61, "#e8ffff36"],
    [0.65, "#ffffff09"],
    [1, "#85d5ff24"],
  ])
    shine.addColorStop(p, c);
  d.fillStyle = shine;
  d.fillRect(0, 0, 256, 384);
  d.fillStyle = "#eeffffa8";
  d.fillRect(3, 1, 2, 383);
  d.fillRect(252, 1, 2, 383);
  return new T.MeshBasicMaterial({
    map: texture(d.canvas),
    transparent: true,
    depthWrite: false,
  });
}

// Batch repeated packs and fixtures by material. The price and label quads
// have per-product UV coordinates in one shared atlas.
function batch(parent, atlas, art) {
  const groups = new Map(),
    position = [],
    uv = [],
    tmp = new T.Object3D();
  function put(geom, mat, color) {
    const key = geom.id + "-" + mat.id;
    if (!groups.has(key)) groups.set(key, { geom, mat, items: [] });
    tmp.updateMatrix();
    groups.get(key).items.push([tmp.matrix.clone(), new T.Color(color)]);
  }
  function box(x, y, z, w, h, d, color, geom = cube, mat = paper) {
    tmp.position.set(x, y, z);
    tmp.scale.set(w, h, d);
    tmp.rotation.set(0, 0, 0);
    put(geom, mat, color);
  }
  function rod(a, b, d, color = steel, mat = shiny) {
    const delta = b.clone().sub(a);
    tmp.position.copy(a).lerp(b, 0.5);
    tmp.scale.set(d, delta.length(), d);
    tmp.quaternion.setFromUnitVectors(new V(0, 1, 0), delta.normalize());
    put(round, mat, color);
  }
  function label(x, y, z, w, h, id, price = false) {
    const tile = art.styles[id],
      s = art.scale;
    const u = ((tile.x + 1) * s) / art.canvas.width,
      v = 1 - ((tile.y + (price ? front + 1 : 1)) * s) / art.canvas.height;
    const r = u + ((W - 2) * s) / art.canvas.width,
      b = v - (((price ? H - front : front) - 2) * s) / art.canvas.height;
    const curved = !price && (tile.jar || tile.bottle);
    const puff = !price && tile.bag && !curved;
    const count = curved || puff ? 8 : 1;
    for (let segment = 0; segment < count; segment++)
      for (const [a, c] of [
        [0, 1],
        [1, 1],
        [1, 0],
        [0, 1],
        [1, 0],
        [0, 0],
      ]) {
        const t = (segment + a) / count,
          angle = (t - 0.5) * 2.72;
        position.push(
          x + (curved ? Math.sin(angle) * w * 0.53 : w * (t - 0.5)),
          y + h * (0.5 - c),
          z + (curved ? Math.cos(angle) * w * 0.53 : puff ? w * 0.11 * Math.sin(Math.PI*t) : 0),
        );
        uv.push(u + (r - u) * t, c ? b : v);
      }
  }
  function fruit(i, x, y, z, size, k = 0) {
    const name = art.styles[i].name;
    const tint = shadeColor
      .set(produce(name))
      .multiplyScalar(0.84 + 0.18 * Math.cos(k * 7 + i));
    const angle = Math.sin(k * 5 + i) * 0.42;
    const piece = (a, b, c, w, h, d, geom, color, r) => {
      tmp.position.set(a, b, c);
      tmp.scale.set(w, h, d);
      tmp.rotation.set(0.13, angle, r);
      put(geom, fruitSkin, color);
    };
    if (/Banana/.test(name)) {
      for (let j = 0; j < 3; j++)
        piece(
          x,
          y + size * 0.6,
          z + 0.025 * (j - 1),
          size * 1.12,
          size * 1.12,
          size,
          banana,
          tint,
          -2.55 + angle * 0.55,
        );
      return;
    }
    if (/Grape|berries|Cherries|Peas|Broccoli/.test(name)) {
      for (let j = 0; j < 6; j++)
        piece(
          x + Math.cos(j * 2.4) * size * 0.27,
          y + size * (0.32 + j * 0.057),
          z + Math.sin(j * 2.4) * size * 0.27,
          size * 0.46,
          size * 0.49,
          size * 0.46,
          fruitShape,
          tint,
          angle,
        );
      return;
    }
    const long =
      /Carrot|Cucumber|Zucchini|Gourd|Drumstick|Beans|Okra|Chillies|Corn|Radish/.test(
        name,
      );
    const pear = /Pear|Avocado|Mango|Papaya|Brinjal|Pineapple/.test(name);
    const leafy = /Leaves|Spinach|Lettuce|Spring Onion/.test(name);
    const h = size * (long ? 1.41 : pear ? 1.23 : 0.97);
    piece(
      x,
      y + h * 0.5,
      z,
      size * (long ? 0.49 : 0.99),
      h,
      size * (long ? 0.5 : 0.92),
      /Carrot|Radish/.test(name) ? cork : fruitShape,
      tint,
      angle,
    );
    if (
      /Apple|Pear|Tomato|Orange|Capsicum|Pineapple|Mango|Lemon|Brinjal|Lime|Guava|Pumpkin/.test(
        name,
      ) ||
      leafy
    ) {
      const stalk = x - Math.sin(angle) * h * 0.39;
      piece(
        stalk,
        y + h * 0.98,
        z,
        size * 0.05,
        size * 0.22,
        size * 0.06,
        round,
        "#5c4921",
        angle,
      );
      const leaves = leafy ? 5 : /Pineapple/.test(name) ? 3 : 1;
      for (let j = 0; j < leaves; j++)
        piece(
          stalk + size * (leaves === 1 ? 0.12 : (j - (leaves - 1) / 2) * 0.15),
          y + h * 0.99,
          z,
          size * (leafy ? 0.36 : 0.19),
          size * (leafy ? 0.95 : leaves === 1 ? 0.38 : 0.66),
          size * 0.11,
          fruitShape,
          j % 2 ? "#318130" : "#6bab28",
          leaves === 1 ? -1.08 : (leaves / 2 - j) * 0.41,
        );
    }
  }
  function crate(p, x, y) {
    const wood = "#b97a3d";
    box(x, y + 0.048, -0.182, 1.08, 0.05, 0.427, "#50311d");
    for (const edge of [-0.528, 0.528])
      box(x + edge, y + 0.117, -0.18, 0.024, 0.155, 0.432, wood);
    for (const h of [0.067, 0.126])
      box(x, y + h, 0.031, 1.07, 0.049, 0.02, h < 0.1 ? "#a36936" : "#d49a55");
    box(x, y + 0.155, 0.04, 1.072, 0.012, 0.014, "#edc084");
    for (const edge of [-0.485, 0.485])
      box(x + edge, y + 0.1, 0.044, 0.046, 0.143, 0.012, "#86512e");
    if (!p.stock) return;
    for (let k = 0; k < 12; k++) {
      const s = 0.145 + 0.009 * Math.sin(k + p.id);
      fruit(
        p.id,
        x + ((k % 6) - 2.5) * 0.164 + (k >= 6 ? 0.035 : 0),
        y + (k >= 6 ? 0.155 : 0.065),
        -0.071 - 0.158 * Math.floor(k / 6) + 0.059 * (k >= 6),
        s,
        k,
      );
    }
  }

  function pack(i, x, y, z, w, h) {
    const { base, color, bottle, jar, bag } = art.styles[i];
    if (art.styles[i].category < 2) return fruit(i, x, y, z, w * 0.94);
    if (bottle || jar) {
      const dia = w * 0.91,
        bh = h * (bottle ? 0.76 : 0.91);
      box(x, y + bh / 2, z, dia, bh, dia, bottle ? color : "#814423", round);
      box(x, y + bh * 0.53, z, dia * 1.02, bh * 0.84, dia * 1.02, base, round);
      if (bottle)
        box(
          x,
          y + bh,
          z,
          dia * 0.96,
          h * 0.18,
          dia * 0.96,
          color,
          fruitShape,
          fruitSkin,
        );
      if (bottle)
        box(
          x,
          y + bh + h * 0.04,
          z,
          dia * 0.58,
          h * 0.11,
          dia * 0.58,
          base,
          round,
        );
      box(
        x,
        y + h * 0.928,
        z,
        dia * (bottle ? 0.54 : 1.03),
        h * 0.145,
        dia * (bottle ? 0.54 : 1.03),
        i % 3 === 1 ? "#e42825" : color,
        round,
      );
      label(x, y + bh * 0.53, z, dia, bh * 0.84, i);
    } else {
      const depth = bag ? w * 0.57 : w * 0.64;
      box(x, y + h / 2, z, w, h, depth, base);
      label(x, y + h / 2, z + depth / 2 + 0.001, w, h, i);
      if (bag) {
        box(x, y + h, z, w * 1.025, 0.012, depth * 0.91, color);
        box(x, y + 0.01, z, w, 0.014, depth * 1.025, color);
      }
    }
  }
  function finish() {
    for (const { geom, mat, items } of groups.values()) {
      const mesh = new T.InstancedMesh(geom, mat, items.length);
      items.forEach(([m, c], i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, c);
      });
      parent.add(mesh);
    }
    if (position.length) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
      g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      g.computeVertexNormals();
      parent.add(new T.Mesh(g, atlas));
    }
  }
  return { box, pack, rod, label, finish, crate, styles: art?.styles };
}
function clear(group) {
  group.traverse((obj) => {
    if (obj.isInstancedMesh) obj.dispose();
    else if (obj.isMesh) obj.geometry.dispose();
    if (obj.material?.userData.sign || obj.material?.userData.temporary) {
      obj.material.map.dispose();
      obj.material.dispose();
    }
  });
  group.clear();
}
function sign(group, x, y, z, w, h, text, bg, fg = "white", logo = false) {
  const d = surface(1024, Math.round((1024 * h) / w)),
    height = d.canvas.height;
  d.fillStyle = bg;
  d.fillRect(0, 0, 1024, height);
  d.textAlign = "center";
  d.textBaseline = "middle";
  d.font = "900 " + Math.floor(height * 0.66) + "px Arial";
  d.fillStyle = fg;
  d.fillText(text, logo ? 578 : 512, height * 0.535, logo ? 730 : 965);
  if (logo) {
    d.fillStyle = "#ffda50";
    d.beginPath();
    d.arc(122, height * 0.56, 58, 0, pi * 2);
    d.fill();
    d.fillStyle = "#b2ed85";
    d.beginPath();
    d.ellipse(148, height * 0.56 - 62, 33, 14, -0.7, 0, pi * 2);
    d.fill();
  }
  const mat = new T.MeshBasicMaterial({ map: texture(d.canvas) });
  mat.userData.sign = true;
  const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z);
  group.add(m);
}
function room(scene, atlas, art, products, displays) {
  const { box, finish } = batch(scene);
  const d = surface(768, 768);
  d.fillStyle = "#dedcd6";
  d.fillRect(0, 0, 768, 768);
  for (let i = 0; i < 19000; i++) {
    d.fillStyle = i % 2 ? "#635c5420" : "#ffffff70";
    d.fillRect(
      Math.random() * 768,
      Math.random() * 768,
      Math.random() * 3,
      Math.random() * 3,
    );
  }
  for (let i = 0; i < 768; i += 192) {
    d.fillStyle = "#68695e72";
    d.fillRect(i, 0, 1.4, 768);
    d.fillRect(0, i, 768, 1.4);
    d.fillStyle = "#fff8";
    d.fillRect(i + 2, 0, 1, 768);
    d.fillRect(0, i + 2, 768, 1);
  }
  const map = texture(d.canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  const mid = (lanes[0] + lanes.at(-1)) / 2;
  const width = lanes.at(-1) - lanes[0] + 5.6;
  map.repeat.set(width * 0.375, 11);
  const floor = new T.Mesh(new T.PlaneGeometry(width, 30), polishedTile(map));
  floor.rotation.x = -pi / 2;
  floor.position.x = mid;
  floor.position.z = 1.2;
  scene.add(floor);
  const shadow = surface(64, 64);
  for (let i = 0; i < 24; i++) {
    shadow.fillStyle = "#21281c0b";
    shadow.fillRect(i, i, 64 - i * 2, 64 - i * 2);
  }
  const shadeMat = new T.MeshBasicMaterial({
    map: texture(shadow.canvas),
    transparent: true,
    depthWrite: false,
  });
  function shade(x, z, w, l) {
    const m = new T.Mesh(new T.PlaneGeometry(w, l), shadeMat);
    m.rotation.x = -pi / 2;
    m.position.set(x, 0.004, z);
    scene.add(m);
  }
  box(mid, 4.55, 1.2, width, 0.16, 30, "#deded8");
  for (let z = -13; z < 16; z += 2) {
    box(mid, 4.31, z, width, 0.24, 0.13, "#bbbdb7");
    for (const x of lanes.flatMap(x => [x-1.6,x+1.6])) {
      box(x, 3.94, z, 0.17, 0.09, 1.94, "#aeb4ad");
      box(x, 3.88, z, 0.14, 0.045, 1.89, "#ffffff", cube, flat);
      box(x, 4.13, z, 0.018, 0.37, 0.018, steel);
    }
  }
  for (const x of lanes) {
    box(x, 4.05, 1.2, 0.07, 0.075, 29.8, "#ba3830");
    for (let z = -12; z < 16; z += 3)
      box(x, 3.99, z, 0.09, 0.09, 0.09, "#9e302b");
  }
  for (const side of [-1, 1]) {
    box(mid + side * (width/2 - .085), 2.25, 1.2, 0.15, 4.5, 30, cream);
    box(mid + side * (width/2 - .196), 3.25, 1.2, 0.07, 0.7, 30, green);
    const z = side < 0 ? -13.55 : 15.98;
    box(mid, 2.25, z, width, 4.5, 0.15, cream);
    box(mid, 3.2, z - side * 0.1, width, 1.05, 0.09, green, cube, flat);
    box(mid, 2.64, z - side * 0.1, width, 0.08, 0.09, "#ffbd16");
  }
  const front = new T.Group();
  front.position.z = 15.8;
  front.rotation.y = pi;
  scene.add(front);
  sign(front, 0, 3.2, 0, 4, 0.86, "BILLING  &  EXIT", green);
  sign(scene, 0, 3.2, -13.38, 3.35, 0.91, "MR MART", green, "#ffffff", true);
  sign(scene, -5.2, 3.2, -13.38, 3.1, 0.58, "DAIRY & EGGS", green);
  sign(scene, 5.2, 3.2, -13.38, 3.1, 0.58, "OILS & GHEE", green);
  const offers = products.filter((p) => p.listPrice > p.price && p.stock);
  for (const x of [lanes[0]-2.07, ...lanes.slice(1).map(x => x-2.6), lanes.at(-1)+2.07]) {
    shade(x, 0, 2.44, 19.5);
    for (const side of [-1, 1]) {
      const end = new T.Group();
      end.position.set(x, 0, side * 8.99);
      end.rotation.y = side < 0 ? pi : 0;
      end.userData.endcap = side;
      scene.add(end);
      const f = batch(end, atlas, art);
      f.box(0, 1.31, 0, 1.09, 2.62, 0.08, "#ebeadf");
      f.box(0, 0.12, 0.17, 1.08, 0.24, 0.42, green);
      f.box(0, 2.4, 0.065, 1.08, 0.46, 0.08, "#dc2626");
      sign(end, 0, 2.41, 0.11, 1.04, 0.28, "LOW PRICES", "#dc2626");
      for (let r = 0; r < 5; r++) {
        const p =
          offers[(Math.round((x + 8) * 2) + r + 5 * side + 10) % offers.length];
        if (!p) continue;
        const y = 0.24 + r * 0.39;
        const center = new V(x, y + 0.18, side * 9.23);
        displays.push({
          p,
          center,
          bounds: new T.Box3().setFromCenterAndSize(
            center,
            new V(1.06, 0.375, 0.39),
          ),
          front: side,
        });
        f.box(0, y, 0.19, 1.08, 0.06, 0.42, "#fafafa");
        for (let j = -2; j <= 2; j++)
          f.pack(p.id, j * 0.201, y + 0.032, 0.23, 0.188, 0.31);
        f.label(0, y, 0.41, 0.3, 0.08, p.id, true);
      }
      f.finish();
    }
  }
  lanes.forEach((x, i) => {
    // Hanging signs and front-facing category boards.
    for (const z of [6.05, -6.05]) {
      for (const s of [-0.82, 0.82])
        box(x + s, 3.78, z, 0.016, 1, 0.016, steel);
      box(x, 3.03, z, 2.42, 0.73, 0.08, green, cube, flat);
      const tag = new T.Group();
      tag.position.set(x, 3.03, z);
      scene.add(tag);
      if (z < 0) tag.rotation.y = pi;
      sign(
        tag,
        0,
        0.13,
        0.05,
        2.35,
        0.38,
        "AISLE  " + String(i+1).padStart(2,"0"),
        green,
        "#ffdf50",
      );
      sign(
        tag,
        0,
        -0.18,
        0.05,
        2.35,
        0.23,
        zones[i].slice(0,2).map(c => names[c]).join(" • "),
        green,
      );

      const reverse = tag.clone();
      reverse.rotation.y += pi;
      scene.add(reverse);
    }
    const a = x + 1.2;
    shade(a, 14, 1.9, 3.5);
    box(a, 0.46, 14, 0.97, 0.92, 2.42, green);
    box(a, 0.93, 14, 1.07, 0.09, 2.5, steel);
    box(a, 0.99, 13.68, 0.87, 0.035, 1.57, "#293437");
    box(a, 1.2, 14.54, 0.08, 0.48, 0.08, steel);
    box(a, 1.47, 14.54, 0.61, 0.38, 0.07, "#182322");
    sign(front, -a, 1.47, 1.302, 0.55, 0.29, "MR MART", "#183533", "#86f5ac");
    box(a + 0.39, 1.78, 14.92, 0.038, 1.68, 0.038, steel);
    box(a + 0.39, 2.62, 14.92, 0.72, 0.52, 0.11, "#ffcc30");
    sign(
      front,
      -a - 0.39,
      2.62,
      0.945,
      0.7,
      0.44,
      String(i+1).padStart(2,"0"),
      "#ffcc30",
      "#174431",
    );
    sign(front, -a, 0.52, 3.02, 0.92, 0.25, "CHECKOUT", green);
    box(x - 1, 1.22, 15.82, 2.38, 2.44, 0.08, "#455653");
    for (const dx of [-0.58, 0.58]) {
      box(x - 1 + dx, 1.2, 15.74, 1.12, 2.31, 0.07, "#b6d7db");
      box(x - 1 + dx, 1.1, 15.68, 1.11, 0.13, 0.06, green);
    }
  });
  finish();
}
function trolley(camera) {
  const cart = new T.Group();
  camera.add(cart);
  const { rod, box, finish } = batch(cart);
  // Tapered chrome wire basket with a raised handle.
  function v(x, y, z) {
    return new V(
      x * (0.292 + 0.042 * y + 0.04 * z),
      y * 0.39,
      -0.385 + z * 0.765 + y * (z - 0.5) * 0.098,
    );
  }
  for (const z of [0, 1])
    for (let k = -9; k <= 9; k++) rod(v(k / 9, 0, z), v(k / 9, 1, z), 0.0058);
  for (const x of [-1, 1])
    for (let k = 0; k <= 19; k++) rod(v(x, 0, k / 19), v(x, 1, k / 19), 0.0058);
  for (let k = 0; k <= 6; k++) {
    const y = k / 6,
      d = k === 6 ? 0.013 : 0.005;
    for (const x of [-1, 1]) rod(v(x, y, 0), v(x, y, 1), d);
    for (const z of [0, 1]) rod(v(-1, y, z), v(1, y, z), d);
  }
  for (let k = -9; k <= 9; k++) rod(v(k / 9, 0, 0), v(k / 9, 0, 1), 0.006);
  for (let k = 0; k <= 16; k++) rod(v(-1, 0, k / 16), v(1, 0, k / 16), 0.006);
  for (const x of [-1, 1]) {
    rod(v(x, 0, 1), new V(x * 0.38, 0.46, 0.57), 0.025);
    rod(v(x, 0, 0), v(x, 1, 0), 0.012);
    rod(v(x, 0, 0), new V(x * 0.28, -0.35, -0.35), 0.023);
    rod(new V(x * 0.28, -0.35, -0.35), new V(x * 0.28, -0.35, 0.38), 0.023);
    for (const z of [-0.35, 0.38])
      rod(
        new V(x * 0.28 - 0.02, -0.42, z),
        new V(x * 0.28 + 0.02, -0.42, z),
        0.123,
        "#242925",
        paper,
      );
  }
  box(0, 0.17, 0.395, 0.57, 0.16, 0.015, green);
  box(0, 0.38, -0.429, 0.59, 0.029, 0.027, "#007448");
  for (const x of [-1, 1]) {
    rod(v(x, 1, 0), v(x, 1, 1), 0.018, "#006b43", paper);
    box(0.332 * x, 0.38, -0.418, 0.041, 0.056, 0.075, "#085337");
  }
  sign(cart, 0, 0.34, -0.412, 0.233, 0.067, "MR MART", "#00633f", "#fff", true);
  box(0, 0.341, -0.429, 0.24, 0.072, 0.022, "#00633f");
  rod(new V(-0.4, 0.46, 0.57), new V(0.4, 0.46, 0.57), 0.046, "#e52620");
  for (const x of [-0.395, 0.395])
    rod(
      new V(x - 0.025, 0.46, 0.57),
      new V(x + 0.025, 0.46, 0.57),
      0.053,
      "#97221c",
    );
  finish();
  return cart;
}
export function build(canvas, products, art, events) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: devicePixelRatio < 1.5,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(66, 1, 0.035, 95);
  scene.background = new T.Color("#fbfaf3");
  scene.fog = new T.FogExp2(0xf6fff6, 0.045);
  const sky = new T.HemisphereLight(0xfffefa, 0xe2dbd0, 2.24);
  const lamp = new T.DirectionalLight(0xfffdf6, 1.08);
  lamp.position.set(3, 7, 2);
  const fill = new T.DirectionalLight(0xe8faff, 0.69);
  fill.position.set(-4, 3, -1);
  scene.add(camera, sky, lamp, fill);
  const atlas = new T.MeshBasicMaterial({ map: texture(art.canvas) });
  const glass = coldGlass();
  const displays = [];
  room(scene, atlas, art, products.slice(0, 600), displays);
  const contact = surface(128, 128);
  const falloff = contact.createRadialGradient(64, 64, 0, 64, 64, 64);
  falloff.addColorStop(0, "#18232160");
  falloff.addColorStop(0.5, "#19251f41");
  falloff.addColorStop(1, "#19251f00");
  contact.fillStyle = falloff;
  contact.fillRect(0, 0, 128, 128);
  const cast = new T.Mesh(
    new T.PlaneGeometry(1.46, 1.99),
    new T.MeshBasicMaterial({
      map: texture(contact.canvas),
      transparent: true,
      depthWrite: false,
    }),
  );
  cast.rotation.order = "YXZ";
  cast.rotation.x = -pi / 2;
  scene.add(cast);
  const cart = trolley(camera),
    contents = new T.Group(),
    aisle = new T.Group();
  cart.add(contents);
  scene.add(aisle);
  const slots = new Map(),
    point = new V(),
    ray = new T.Raycaster();
  let yaw = -0.14,
    pitch = -0.125,
    current = -1,
    dirty = true,
    flight,
    focus,
    hover,
    drag,
    then = 0;
  const keys = new Set();
  camera.position.set(0, 1.51, 6.85);
  // Share the original atlas. Reclaim extra textures when shelves leave the window.
  function localBatch(parent, items) {
    if (items.every((p) => p.id < 600)) return batch(parent, atlas, art);
    const sheet = labels(items, .75);
    const local = new T.MeshBasicMaterial({ map: texture(sheet.canvas) });
    local.userData.temporary = true;
    return batch(parent, local, sheet);
  }
  function shelf(
    category,
    side,
    back,
    lane,
    items = products.filter((p) => p.category === category),
  ) {
    const row = new T.Group(),
      end = side === 0;
    const width = end ? 3.88 : 8.96, columns = Math.ceil(items.length / 5), step = width / columns;
    if (end) row.position.z = -12.94;
    else {
      row.rotation.y = (-side * pi) / 2;
      row.position.set(2.06 * side, 0, ((back ? -1 : 1) * width) / 2);
    }
    row.position.x += lanes[lane];
    row.userData = { lane, end, side, back, category };
    aisle.add(row);
    const { box, pack, label, finish, crate, styles } = localBatch(row, items);
    box(0, 1.25, -0.48, width, 2.5, 0.08, "#dee0da");
    box(0, 0.12, -0.25, width, 0.24, 0.5, green);
    box(0, 0.05, -0.25, width, 0.09, 0.51, "#154532");
    box(0, 2.45, -0.22, width, 0.39, 0.49, end ? "#172623" : green, cube, flat);
    if (end) {
      const titles = category >= 15 ? [names[category]] :
        category === 2
          ? ["Dairy", "Yogurt", "Fresh milk", "Cheese"]
          : category === 8
            ? ["Cold drinks", "Juice", "Water", "Soda"]
            : ["Oils", "Ghee", "Cooking", "Specialty"];
      titles.forEach((t, j) =>
        sign(
          row,
          ((j - (titles.length-1)/2) * width) / titles.length,
          2.44,
          0.035,
          width / titles.length,
          0.27,
          t,
          "#172623",
        ),
      );
    } else {
      for (const j of [-1, 1])
        sign(
          row,
          (j * width) / 4,
          2.45,
          0.03,
          2.2,
          0.385,
          names[items[j<0?0:items.length-1].category],
          green,
        );
      for (let k = -3; k <= 3; k += 2)
        box(k * (width / 8), 2.45, 0.033, 0.072, 0.072, 0.006, "#ffdb56", cube, flat);
    }
    for (let k = 0; k <= 5; k++) {
      const y = 0.245 + k * 0.4;
      box(0, y, -0.195, width, 0.052, 0.49, cream);
      box(0, y, 0.05, width, 0.072, 0.02, "#fdfbf6");
      box(0, y - 0.042, 0.048, width, 0.012, 0.023, "#a2a69d");
      box(0, y + 0.032, -0.21, width, 0.005, 0.32, "#83847f");
      box(
        0,
        y - 0.062,
        -0.016,
        width,
        0.012,
        0.034,
        end ? "#dbfbff" : "#fff8db",
        cube,
        flat,
      );
      box(0, y + 0.04, -0.072, width, 0.015, 0.11, "#565950");
      box(0, y + 0.037, 0.055, width, 0.009, 0.017, "#dadad2");
    }
    for (let j = -4; j <= 4; j += 2) {
      box(j * (width / 8), 1.24, -0.42, 0.035, 2.06, 0.055, "#bcc3be");
      if (end) {
        box(j * (width / 8), 1.2, 0.09, 0.038, 2.18, 0.045, "#18211f");
        if (j < 4)
          box(j * (width / 8) + 0.069, 1.26, 0.13, 0.022, 0.53, 0.027, "#273732");
      }
    }
    if (end) {
      for (let j = -3; j <= 3; j += 2) {
        const door = new T.Mesh(
          new T.PlaneGeometry((width / 8) * 2 - 0.046, 1.994),
          glass,
        );
        door.position.set(j * (width / 8), 1.244, 0.104);
        row.add(door);
        box(
          j * (width / 8) - (width / 8) + 0.034,
          1.24,
          0.092,
          0.014,
          1.98,
          0.018,
          "#dcffff",
          cube,
          flat,
        );
      }
    }

    row.updateMatrixWorld(true);
    items.forEach((p, k) => {
      const level = k % 5,
        x = (Math.floor(k / 5) - (columns-1)/2) * step,
        y = 0.245 + level * 0.4;
      const { bottle, jar, bag } = styles[p.id],
        n = columns > 8 ? (end ? 1 : 2) : end ? 2 : bottle ? 5 : 4;
      const w = ((step - 0.07) / n) * 0.94,
        h = bottle
          ? 0.325
          : jar
            ? 0.21
            : bag
              ? 0.285
              : 0.26 + (p.id % 4) * 0.017;
      const z = -0.095;
      if (category < 2) crate(p, x, y);
      else if (p.stock)
        for (let j = 0; j < n; j++) {
          const dx = x + ((j - (n - 1) / 2) * (step - 0.07)) / n;
          pack(p.id, dx, y + 0.034, z, w, h);
        }
      for (const j of step < .8 ? [0] : [-0.25, 0.25])
        label(x + j, y, 0.062, Math.min(.29,step*.8), 0.071, p.id, true);
      if (p.stock && p.listPrice > p.price) {
        box(
          x + step * 0.41,
          y - 0.063,
          0.071,
          0.055,
          0.01,
          0.003,
          "#ffdb55",
          cube,
          flat,
        );
        box(
          x + step * 0.41,
          y - 0.035,
          0.065,
          0.076,
          0.102,
          0.009,
          "#e72a21",
          cube,
          flat,
        );
      }
      const bounds = new T.Box3(
        new V(x - step * 0.5, y - 0.039, -0.22),
        new V(x + step * 0.5, y + h + 0.04, 0.067),
      ).applyMatrix4(row.matrixWorld);
      const center = new V(x, y + h * 0.55 + 0.03, 0.015).applyMatrix4(
        row.matrixWorld,
      );
      slots.set(p.id, { p, bounds, center, side, lane });
    });
    finish();
  }
  const ranges = zones.map(zone => zone.flatMap(c => products.filter(p => p.category === c)));
  let targets = [];
  function load(index) {
    if (index === current) return;

    for (const row of [...aisle.children]) {
      if (Math.abs(row.userData.lane-index) <= 1) continue;
      clear(row);
      aisle.remove(row);
    }
    for (const [id, slot] of slots)
      if (Math.abs(slot.lane-index) > 1) slots.delete(id);
    for (let lane=Math.max(0,index-1); lane<=Math.min(index+1,lanes.length-1); lane++) {
      if (aisle.children.some(row => row.userData.lane === lane)) continue;
      const range = ranges[lane];
      for (let i=0; i<5; i++) {
        const items = range.slice(i*range.length/5,(i+1)*range.length/5);
        if (items.length) shelf(items[0].category, i===4 ? 0 : i<2 ? -1 : 1, i%2===1, lane, items);
      }
    }
    targets = [...slots.values(), ...displays];
    current = index;
    events.aisle(index);

    dirty = true;
  }
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let paused = null,
    tour = null,
    stride = 0,
    speed = new V(),
    bounce = 0;
  function stop() {
    paused = null;
    if (tour) events.walking(false);
    tour = null;
  }
  function guide(short = false) {
    const start = current;
    const path = route(T, start, short);
    tour = { path, length: path.getLength(), distance: 0, short };
    hover = null;
    speed.set(0, 0, 0);
    events.walking(true);
    dirty = true;
  }
  function reset() {
    stop();
    camera.position.set(lanes[current], 1.58, 12);
    speed.set(0, 0, 0);
    yaw = 0;
    pitch = -0.105;
    hover = null;
    dirty = true;
  }
  function step(dt) {
    const pos = camera.position;
    if (keys.size) stop();
    if (tour) {
      const { path, length, short } = tour;
      tour.distance = Math.min(
        length,
        tour.distance + dt * (short ? 1.5 : 1.78),
      );
      const t = tour.distance / length;
      const tangent = path.getTangentAt(t);
      path.getPointAt(t, pos);
      yaw =
        Math.atan2(-tangent.x, -tangent.z) +
        (reduced ? 0 : 0.14 * Math.sin(tour.distance * 0.59));
      pitch = -0.105;
      hover = null;
      dirty = true;
      if (t >= 1) {
        stop();
        if (short) {
          const path = route(T, current);
          paused = {
            path,
            length: path.getLength(),
            distance: 7,
            short: false,
          };
        }
      }
    } else if (keys.size || speed.lengthSq() > 0.0001) {
      const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
      yaw += axis("q", "e") * dt * 1.9;
      pitch = clamp(pitch + axis("r", "f") * dt * 1.25, -1.08, 0.57);
      const move = new V(axis("d", "a"), 0, axis("s", "w"))
        .normalize()
        .applyAxisAngle(new V(0, 1, 0), yaw);
      speed.lerp(move.multiplyScalar(2.45), 1 - Math.exp(-dt * 11));
      // Slide along the faces of fixtures. Cross through the two open ends only.
      const x = clamp(pos.x + speed.x * dt, lanes[0]-1.87, lanes.at(-1)+1.87),
        z = clamp(pos.z + speed.z * dt, -12.03, 15.02);
      if (free(x, pos.z)) pos.x = x;
      if (free(pos.x, z)) pos.z = z;
      hover = null;
      dirty = true;
    }
    if (!dirty) return;
    const next = nearest(pos.x);
    if (current !== next) load(next);
    const walking = tour ? 1 : Math.min(1, speed.length() / 2);
    stride += dt * walking * 9.3;
    bounce = reduced ? 0 : walking * 0.014 * Math.sin(stride);
    pos.y = 1.58 + bounce;
    cart.rotation.z = reduced ? 0 : 0.009 * walking * Math.sin(stride * 0.5);
    cast.position.set(
      pos.x - Math.sin(yaw) * 1.46,
      0.009,
      pos.z - Math.cos(yaw) * 1.46,
    );
    cast.rotation.y = yaw;
    events.billing(pos.z > 11.5 && Math.cos(yaw) < -0.4);
    for (const obj of scene.children) {
      if (obj.userData.endcap) obj.visible = obj.userData.endcap * pos.z > 8.5;
    }
    // Hide shelves behind solid dividers and the reverse faces of end displays.
    for (const row of aisle.children) {
      const { lane, end, side, back } = row.userData;
      const same = lane === current;
      row.visible = end
        ? same || pos.z < -8.6
        : (same || (Math.abs(pos.z) > 8.6 && back === pos.z < 0)) &&
          side * (pos.x - row.position.x) < 0.15;
    }
  }
  function locate(p) {
    stop();
    speed.set(0, 0, 0);
    load(zones.findIndex(zone => zone.includes(p.category)));
    const { side, center } = slots.get(p.id);
    const dist = 1.12;
    camera.position.set(
      side ? center.x - side * dist : center.x,
      1.58,
      side ? center.z : center.z + dist,
    );
    yaw = (-side * pi) / 2;
    pitch = Math.atan2(center.y - camera.position.y, dist);
    hover = null;
    dirty = true;
    events.focus(p);
  }
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.fov = camera.aspect < 0.8 ? 80 : 66;
    camera.updateProjectionMatrix();
    const narrow = camera.aspect < 0.8;
    cart.position.set(0, narrow ? -0.84 : -0.94, narrow ? -1.26 : -1.7);
    cart.scale.setScalar(narrow ? Math.min(0.78, camera.aspect * 1.56) : 0.96);
    cart.rotation.x = 0.44;
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        1.75,
        Math.sqrt(2200000 / (innerWidth * innerHeight)),
      ),
    );
    renderer.setSize(innerWidth, innerHeight, false);
    dirty = true;
  }
  function basket(ids) {
    if (flight) {
      camera.remove(flight.node);
      clear(flight.node);
      flight = null;
    }
    clear(contents);
    const { pack, finish } = localBatch(
      contents,
      [...new Set(ids.slice(-12))].map((i) => products[i]),
    );
    ids
      .slice(-12)
      .forEach((id, i) =>
        pack(
          id,
          ((i % 3) - 1) * 0.19,
          0.01 + Math.floor(i / 9) * 0.24,
          -0.24 + (Math.floor(i / 3) % 3) * 0.185,
          0.167,
          0.305 - (id % 3) * 0.017,
        ),
      );
    finish();
    dirty = true;
  }
  function fly(p, ids) {
    const slot = pointed?.p === p ? pointed : slots.get(p.id);
    basket(ids.slice(0, -1));
    if (!slot || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return basket(ids);
    const node = new T.Group(),
      start = camera.worldToLocal(slot.center.clone());
    camera.add(node);
    const { pack, finish } = localBatch(node, [p]);
    pack(p.id, 0, -0.14, 0, 0.18, 0.29);
    finish();
    flight = { node, start, ids, time: performance.now() };
  }
  let pointed;
  function hit(at) {
    ray.setFromCamera(at || { x: 0, y: 0 }, camera);
    let best,
      dist = 7;
    pointed = null;
    for (const slot of targets) {
      if (slot.front && slot.front * camera.position.z < 9.12) continue;
      if (
        slot.side &&
        (slot.lane !== current ||
          slot.side * (camera.position.x - slot.center.x) > 0)
      )
        continue;
      if (slot.side === 0 && camera.position.z > -8.95 && slot.lane !== current)
        continue;
      if (ray.ray.intersectBox(slot.bounds, point)) {
        const d = camera.position.distanceTo(point);
        if (d < dist) {
          dist = d;
          best = slot.p;
          pointed = slot;
        }
      }
    }
    return best;
  }
  function pointer(e) {
    return {
      x: (2 * e.clientX) / innerWidth - 1,
      y: 1 - (2 * e.clientY) / innerHeight,
    };
  }
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    stop();
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, yaw, pitch, moved: false };
  };
  canvas.onpointermove = (e) => {
    if (!e.isPrimary) return;
    if (drag) {
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) < 5 && !drag.moved) return;
      drag.moved = true;
      yaw = drag.yaw - (dx * 3.1) / Math.min(innerHeight, innerWidth * 1.35);
      pitch = clamp(drag.pitch - (dy * 2.2) / innerHeight, -1.08, 0.57);
      hover = null;
      dirty = true;
    } else if (e.movementX || e.movementY) {
      // Only the HUD changes when hovering. Avoid redrawing the entire aisle.
      hover = pointer(e);
      const next = hit(hover);
      if (next !== focus) {
        focus = next;
        events.focus(next);
      }
      canvas.style.cursor = next ? "pointer" : "grab";
    }
  };
  canvas.onpointerup = (e) => {
    if (!drag || !e.isPrimary) return;
    if (!drag.moved) {
      const p = hit(pointer(e));
      if (p) {
        events.focus(p);
        events.pick(p);
      }
    }
    drag = null;
  };
  canvas.onpointercancel = () => (drag = null);
  canvas.onpointerleave = () => {
    hover = null;
  };
  let slowFrames = 0;
  function animate(now) {
    if (tour || keys.size) {
      slowFrames = now - then > 48 ? slowFrames + 1 : 0;
      if (slowFrames >= 5 && renderer.getPixelRatio() > 0.85) {
        renderer.setPixelRatio(Math.max(0.85, renderer.getPixelRatio() * 0.8));
        slowFrames = 0;
      }
    }
    const dt = clamp((now - then) / 1000, 0, 0.07);
    then = now;
    step(dt);
    if (flight) {
      const { node, start, ids, time } = flight,
        t = clamp((now - time) / 610, 0, 1);
      const dest = new V(0, 0.16, -0.16).applyMatrix4(cart.matrix);
      node.position.lerpVectors(start, dest, t * t * (3 - 2 * t));
      node.position.y += Math.sin(t * pi) * 0.46;
      node.rotation.z = Math.sin(t * pi) * 0.46;
      if (t === 1) basket(ids);
      dirty = true;
    }
    if (dirty) {
      camera.rotation.set(pitch, yaw, 0, "YXZ");
      camera.updateMatrixWorld();
      const next = hit(hover);
      if (next !== focus) {
        focus = next;
        events.focus(next);
      }
      canvas.style.cursor = drag ? "grabbing" : focus ? "pointer" : "grab";
      renderer.render(scene, camera);
      dirty = false;
    }
    requestAnimationFrame(animate);
  }
  load(events.initial);
  reset();
  if (!reduced) guide(true);
  resize();
  addEventListener("resize", resize);
  animate(performance.now());
  return {
    keys,
    basket,
    fly,
    locate,
    reset,
    stop,
    toggle() {
      if (tour) {
        paused = tour;
        tour = null;
        events.walking(false);
      } else if (paused) {
        tour = paused;
        paused = null;
        events.walking(true);
      } else guide();
    },
    enter(index) {
      load(index);
      reset();
    },
  };
}
