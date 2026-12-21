import * as T from "./three.js";
import { names, surface, W, H, front } from "./labels.js";

// Two long shelves and one end display per walkable aisle.
export const zones = [
  [9, 10, 11, 7, 2],
  [3, 0, 14, 1, 8],
  [4, 5, 13, 12, 6],
];
const pi = Math.PI,
  V = T.Vector3,
  clamp = T.MathUtils.clamp;
const cube = new T.BoxGeometry(),
  round = new T.CylinderGeometry(0.5, 0.5, 1, 12);
const paper = new T.MeshLambertMaterial(),
  shiny = new T.MeshPhongMaterial({ specular: 0xbbc4c4, shininess: 25 }),
  flat = new T.MeshBasicMaterial();
const green = "#00784b",
  cream = "#fffdf2",
  steel = "#91979b";
function texture(canvas) {
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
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
    for (const [a, c] of [
      [0, 1],
      [1, 1],
      [1, 0],
      [0, 1],
      [1, 0],
      [0, 0],
    ]) {
      position.push(x + w * (a - 0.5), y + h * (0.5 - c), z);
      uv.push(a ? r : u, c ? b : v);
    }
  }
  function pack(i, x, y, z, w, h) {
    const { base, color, bottle, jar, bag } = art.styles[i];
    if (bottle || jar) {
      const dia = w * 0.91,
        bh = h * (bottle ? 0.76 : 0.91);
      box(x, y + bh / 2, z, dia, bh, dia, bottle ? color : "#814423", round);
      box(x, y + bh * 0.53, z, dia * 1.02, bh * 0.84, dia * 1.02, base, round);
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
      label(x, y + bh * 0.53, z + dia * 0.515, dia * 0.82, bh * 0.84, i);
    } else {
      const depth = bag ? w * 0.57 : w * 0.64;
      box(x, y + h / 2, z, w, h, depth, base);
      label(x, y + h / 2, z + depth / 2 + 0.001, w, h, i);
      if (bag) box(x, y + h, z, w * 1.025, 0.012, depth * 0.91, color);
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
  return { box, pack, rod, label, finish };
}
function clear(group) {
  group.traverse((obj) => {
    if (obj.isInstancedMesh) obj.dispose();
    else if (obj.isMesh) obj.geometry.dispose();
    if (obj.material?.userData.sign) {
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
function room(scene) {
  const { box, finish } = batch(scene);
  const d = surface(1024, 1024);
  d.fillStyle = "#d9d8d5";
  d.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 34000; i++) {
    d.fillStyle = i % 2 ? "#655f521a" : "#ffffff66";
    d.fillRect(
      Math.random() * 1024,
      Math.random() * 1024,
      Math.random() * 3,
      Math.random() * 3,
    );
  }
  for (let i = 0; i < 1024; i += 256) {
    d.fillStyle = "#8d8d852e";
    d.fillRect(i, 0, 1, 1024);
    d.fillRect(0, i, 1024, 1);
  }
  const map = texture(d.canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(2, 7);
  const floor = new T.Mesh(
    new T.PlaneGeometry(6, 21),
    new T.MeshPhongMaterial({ map, shininess: 9, specular: 0x282724 }),
  );
  floor.rotation.x = -pi / 2;
  scene.add(floor);
  box(0, 3.63, 0, 6, 0.16, 21, "#083b2d");
  for (let i = -10; i <= 10; i++) {
    box(0, 3.49, i, 6, 0.12, 0.105, "#12513f");
    for (const x of [-1.72, 0, 1.72]) {
      box(x, 3.424, i, 0.094, 0.038, 0.96, "#7f9286");
      box(x, 3.39, i, 0.069, 0.036, 0.87, "#fffef2", cube, flat);
    }
  }
  for (const side of [-1, 1]) {
    box(side * 2.69, 1.78, 0, 0.15, 3.56, 20, "#f9f8ee");
    box(0, 1.8, side * 9.88, 6, 3.6, 0.18, "#edf1e7");
    box(0, 2.96, side * 9.73, 5.5, 1.18, 0.14, green, cube, flat);
    const end = new T.Group();
    end.position.z = side * 9.64;
    end.rotation.y = side > 0 ? pi : 0;
    scene.add(end);
    sign(end, 0, 2.98, 0, 3.02, 0.78, "MR MART", green, "#fff", true);
    // Contact shadows under the shelf bases.
    const g = surface(128, 4),
      r = g.createLinearGradient(0, 0, 128, 0);
    r.addColorStop(0, "#19291b60");
    r.addColorStop(1, "#19291b00");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 4);
    const shade = new T.Mesh(
      new T.PlaneGeometry(0.73, 18.5),
      new T.MeshBasicMaterial({
        map: texture(g.canvas),
        transparent: true,
        depthWrite: false,
      }),
    );
    shade.rotation.x = -pi / 2;
    shade.rotation.z = side > 0 ? pi : 0;
    shade.position.set(side * 1.79, 0.002, 0);
    scene.add(shade);
  }
  box(0, 1.2, 9.65, 3, 2.4, 0.07, "#30433d");
  for (const x of [-0.71, 0.71]) {
    box(x, 1.16, 9.6, 1.35, 2.25, 0.06, "#b2d7db");
    box(x, 1.12, 9.55, 1.35, 0.18, 0.06, green);
  }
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
    antialias: true,
    powerPreference: "low-power",
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(66, 1, 0.035, 40);
  scene.background = new T.Color("#fbfaf3");
  scene.fog = new T.FogExp2(0xf6fff6, 0.036);
  const sky = new T.HemisphereLight(0xfffefa, 0xe2dbd0, 2.24);
  const lamp = new T.DirectionalLight(0xfff9eb, 1.01);
  lamp.position.set(3, 7, 2);
  const fill = new T.DirectionalLight(0xe8faff, 0.69);
  fill.position.set(-4, 3, -1);
  scene.add(camera, sky, lamp, fill);
  const atlas = new T.MeshBasicMaterial({ map: texture(art.canvas) });
  room(scene);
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
  function shelf(category, side, back) {
    const row = new T.Group(),
      end = side === 0;
    const step = end ? 0.485 : 1.12,
      width = step * 8;
    if (end) row.position.z = -9.18;
    else {
      row.rotation.y = (-side * pi) / 2;
      row.position.set(2.06 * side, 0, ((back ? -1 : 1) * width) / 2);
    }
    aisle.add(row);
    const { box, pack, label, finish } = batch(row, atlas, art);
    box(0, 1.25, -0.48, width, 2.5, 0.08, "#dee0da");
    box(0, 0.12, -0.25, width, 0.24, 0.5, green);
    box(0, 0.05, -0.25, width, 0.09, 0.51, "#154532");
    box(0, 2.45, -0.22, width, 0.39, 0.49, end ? "#172623" : green, cube, flat);
    if (end) {
      const titles =
        category === 2
          ? ["Dairy", "Yogurt", "Fresh milk", "Cheese"]
          : category === 8
            ? ["Cold drinks", "Juice", "Water", "Soda"]
            : ["Oils", "Ghee", "Cooking", "Specialty"];
      titles.forEach((t, j) =>
        sign(
          row,
          ((j - 1.5) * width) / 4,
          2.44,
          0.035,
          width / 4,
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
          names[category],
          green,
        );
      for (let k = -3; k <= 3; k += 2)
        box(k * step, 2.45, 0.033, 0.072, 0.072, 0.006, "#ffdb56", cube, flat);
    }
    for (let k = 0; k <= 5; k++) {
      const y = 0.245 + k * 0.4;
      box(0, y, -0.195, width, 0.052, 0.49, cream);
      box(0, y, 0.05, width, 0.072, 0.02, "#fdfbf6");
      box(0, y - 0.042, 0.048, width, 0.012, 0.023, "#a2a69d");
      box(0, y + 0.032, -0.21, width, 0.005, 0.32, "#b1b4b0");
    }
    for (let j = -4; j <= 4; j += 2) {
      box(j * step, 1.24, -0.42, 0.035, 2.06, 0.055, "#bcc3be");
      if (end) {
        box(j * step, 1.2, 0.09, 0.038, 2.18, 0.045, "#18211f");
        if (j < 4)
          box(j * step + 0.069, 1.26, 0.13, 0.022, 0.53, 0.027, "#273732");
      }
    }
    const items = products.filter((p) => p.category === category);
    row.updateMatrixWorld(true);
    items.forEach((p, k) => {
      const level = k % 5,
        x = (Math.floor(k / 5) - 3.5) * step,
        y = 0.245 + level * 0.4;
      const { bottle, jar, bag } = art.styles[p.id],
        n = end ? 4 : bottle ? 7 : jar ? 6 : 5;
      const w = ((step - 0.07) / n) * 0.94,
        h = bottle
          ? 0.325
          : jar
            ? 0.21
            : bag
              ? 0.285
              : 0.26 + (p.id % 4) * 0.017;
      const z = -0.095;
      if (p.stock)
        for (let j = 0; j < n; j++) {
          const dx = x + ((j - (n - 1) / 2) * (step - 0.07)) / n;
          pack(p.id, dx, y + 0.034, z, w, h);
        }
      for (const j of end ? [0] : [-0.25, 0.25])
        label(x + j, y, 0.062, 0.24, 0.062, p.id, true);
      if (p.listPrice > p.price) {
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
      slots.set(p.id, { p, bounds, center, side });
    });
    finish();
  }
  function load(index) {
    if (index === current) return;
    clear(aisle);
    slots.clear();
    current = index;
    events.aisle(index);
    zones[index].forEach((c, i) =>
      shelf(c, i === 4 ? 0 : i < 2 ? -1 : 1, i % 2 === 1),
    );
    dirty = true;
  }
  function reset() {
    camera.position.set(0, 1.51, 6.85);
    yaw = -0.14;
    pitch = -0.125;
    hover = null;
    dirty = true;
  }
  function locate(p) {
    load(zones.findIndex((zone) => zone.includes(p.category)));
    const { side, center } = slots.get(p.id);
    const dist = 1.48;
    camera.position.set(
      side ? center.x - side * dist : center.x,
      1.51,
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
        1.6,
        Math.sqrt(2400000 / (innerWidth * innerHeight)),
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
    const { pack, finish } = batch(contents, atlas, art);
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
    const slot = slots.get(p.id);
    basket(ids.slice(0, -1));
    if (!slot || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return basket(ids);
    const node = new T.Group(),
      start = camera.worldToLocal(slot.center.clone());
    camera.add(node);
    const { pack, finish } = batch(node, atlas, art);
    pack(p.id, 0, -0.14, 0, 0.18, 0.29);
    finish();
    flight = { node, start, ids, time: performance.now() };
  }
  function hit(at) {
    ray.setFromCamera(at || { x: 0, y: 0 }, camera);
    let best,
      dist = 7;
    for (const slot of slots.values()) {
      if (ray.ray.intersectBox(slot.bounds, point)) {
        const d = camera.position.distanceTo(point);
        if (d < dist) {
          dist = d;
          best = slot.p;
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
  function animate(now) {
    const dt = Math.min(0.07, (now - then) / 1000);
    then = now;
    if (keys.size) {
      const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
      yaw += axis("q", "e") * dt * 1.9;
      pitch = clamp(pitch + axis("r", "f") * dt * 1.25, -1.08, 0.57);
      const move = new V(axis("d", "a"), 0, axis("s", "w"))
        .normalize()
        .applyAxisAngle(new V(0, 1, 0), yaw);
      camera.position.addScaledVector(move, dt * 3.4);
      camera.position.x = clamp(camera.position.x, -1.43, 1.43);
      camera.position.z = clamp(camera.position.z, -8.55, 8.72);
      hover = null;
      dirty = true;
    }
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
  resize();
  addEventListener("resize", resize);
  animate(performance.now());
  return {
    keys,
    basket,
    fly,
    locate,
    reset,
    enter(index) {
      load(index);
      reset();
    },
  };
}
