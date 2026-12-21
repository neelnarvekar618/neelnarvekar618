// Each tile holds a package front and a price strip. Indices are local to the display.
export const W = 192,
  H = 256,
  front = 210,
  cols = 25;
const palette = [
  "#c92330",
  "#ffbb12",
  "#17674c",
  "#e86b13",
  "#176bb0",
  "#6e3b28",
  "#872857",
  "#60a528",
  "#123e69",
  "#ed3549",
];
const brands = [
  "Harvest",
  "Orchard",
  "Meadow",
  "Bakehouse",
  "GOLDEN",
  "Tadka",
  "GOLDEN",
  "Crinkle",
  "Sip!",
  "Daybreak",
  "Brew",
  "Bisco",
  "Pronto",
  "Kitchen",
  "Grove",
];
export const names = [
  "Vegetables",
  "Fruits",
  "Dairy & eggs",
  "Bakery",
  "Staples",
  "Spices",
  "Oil & ghee",
  "Snacks",
  "Drinks",
  "Breakfast",
  "Tea & coffee",
  "Biscuits",
  "Ready meals",
  "Essentials",
  "Nuts & seeds",
  "Rice & grains",
  "Pulses & beans",
  "Flours & baking",
  "Masala & seasoning",
  "Namkeen & chips",
  "Chocolate & sweets",
  "Cereals & mixes",
  "Juice & refreshers",
  "Pickles & sauces",
  "Frozen foods",
  "Laundry & cleaning",
  "Hair care",
  "Bath & body",
  "Personal hygiene",
  "Kitchenware",
  "Storage & utility",
  "Stationery",
  "Bed & bath linen",
  "Clothing",
  "Dry fruit & seeds",
];
export function surface(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d", { willReadFrequently: true });
}
export function labels(products, scale = products.length > 40 ? 0.75 : 1.5) {
  const
    ctx = surface(
      W * Math.min(cols, products.length) * scale,
      H * Math.ceil(products.length / cols) * scale,
    );
  ctx.scale(scale, scale);
  const styles = [];
  for (const [index, p] of products.entries()) {
    const i = p.id,
      c = p.category;
    const bottle =
      [8, 22, 25, 26, 27].includes(c) ||
      (c === 6 && !/Ghee/.test(p.name)) ||
      /Sauce|Ketchup/.test(p.name);
    const jar =
      c === 5 ||
      /Honey|Spread|Jam|Pickle|Peanut Butter|Coffee|Ghee/.test(p.name);
    const bag = [0, 1, 4, 7, 14, 15, 16, 17, 18, 19, 21, 24, 34].includes(c);
    const tone = palette[(i * 3 + c * 7) % palette.length];
    const color = c === 2 && i % 3 ? "#65b7de" : tone;
    const light =
      (c === 2 && i % 3 !== 0) || i % 6 === 0 || (c === 4 && i % 2 === 0);
    const base = light ? "#fff9e8" : color;
    const ink = light ? "#164731" : color === "#ffbb12" ? "#582014" : "#fffbe9";
    const x = (index % cols) * W,
      y = Math.floor(index / cols) * H;
    styles[i] = {
      x,
      y,
      base,
      color,
      bottle,
      jar,
      bag,
      name: p.name,
      category: c,
    };
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);
    function ellipse(x, y, w, h, fill, r = 0) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.ellipse(x, y, w, h, r, 0, Math.PI * 2);
      ctx.fill();
    }
    function text(t, y, font, fill, max = 171) {
      ctx.textAlign = "center";
      ctx.fillStyle = fill;
      ctx.font = font;
      ctx.fillText(t, W / 2, y, max);
    }
    ctx.fillStyle = light ? color : "#0002";
    ctx.fillRect(0, 0, W, 13);
    ctx.fillStyle = light ? color : "#0002";
    ctx.fillRect(0, 185, W, 25);
    if (c === 7 || c === 11) {
      ctx.fillStyle = i % 2 ? "#b52123" : "#193469";
      ctx.beginPath();
      ctx.roundRect(11, 26, 170, 50, 15);
      ctx.fill();
      ctx.strokeStyle = "#ffde65";
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (c === 9 || c === 3) {
      ctx.fillStyle = "#fff3cc";
      ctx.fillRect(0, 23, W, 53);
      ctx.fillStyle = "#ed9b28";
      ctx.fillRect(0, 76, W, 3);
    } else ellipse(96, 52, 82, 33, i % 2 ? "#fff8df" : "#ffdf72", -0.06);
    ctx.save();
    ctx.translate(0, 5);
    ctx.rotate(-0.055);
    text(
      brands[c] || "MR MART",
      63,
      "italic 900 34px Georgia",
      c === 7 || c === 11 ? "#fffbea" : light ? "#134f33" : "#662719",
      146,
    );
    ctx.restore();
    const words = p.name.replace(/ \([^()]+\)$/, "").split(" ");
    let lines = [words.join(" ")];
    if (lines[0].length > 10 && words.length > 1) {
      let best = Infinity;
      for (let k=1;k<words.length;k++) {
        const pair = [words.slice(0,k).join(" "),words.slice(k).join(" ")];
        const width = Math.max(...pair.map(line=>line.length));
        if (width < best) { best=width; lines=pair; }
      }
    }
    ctx.fillStyle = "#fffcf1";
    ctx.beginPath();
    ctx.roundRect(6,83,180,52,6);
    ctx.fill();
    lines.forEach((t, j) =>
      text(t, lines.length === 2 ? 105 + 24 * j : 118, "900 26px Arial", "#112e29", 168),
    );
    ellipse(96, 163, 56, 20, "#36150030");
    ellipse(96, 157, 54, 22, "#fff3c9");
    if (c >= 25 && c <= 33) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(54, 139, 84, 34, 8);
      ctx.fill();
      text("HOME", 163, "bold 17px Arial", "#fff", 72);
    } else if ([7, 11, 9, 14, 3, 4, 5, 12].includes(c)) {
      for (let k = 0; k < 6; k++) {
        const u = 69 + (k % 3) * 25,
          v = 149 + Math.floor(k / 3) * 11;
        ellipse(u, v, 17, 11, "#ae511e", k * 0.8);
        ellipse(u, v - 2, 16, 10, c === 11 ? "#d99547" : "#ffca50", k * 0.8);
        if (c === 11)
          for (let l = -1; l <= 1; l++)
            ellipse(u + l * 6, v + l * 3, 2, 2, "#482310");
      }
    } else {
      for (let k = 0; k < 3; k++) {
        const u = 72 + k * 24,
          v = 156 - (k % 2) * 6;
        ellipse(
          u,
          v,
          17,
          18,
          c === 2
            ? "#fff"
            : c === 0
              ? "#95b539"
              : i % 2
                ? "#e54b1b"
                : "#ffab0a",
        );
        ellipse(u - 6, v - 6, 3, 5, "#fff8", 0.42);
        ellipse(u + 7, v - 17, 11, 4, "#157332", -0.55);
      }
    }
    ctx.fillStyle="#103a32";
    ctx.fillRect(0,183,W,27);
    text(p.unit, 202, "bold 19px Arial", "#fff");
    if (bag) {
      for (let n=0;n<W;n+=4) {
        ctx.fillStyle="#ffffff66";ctx.fillRect(n,0,1,11);
        ctx.fillStyle="#0002";ctx.fillRect(n+1,0,1,11);
      }
    }
    const grad = ctx.createLinearGradient(0, 0, W, 0);
    for (const [s, v] of [
      [0, "#0004"],
      [0.08, "#ffffff40"],
      [0.26, "#fff0"],
      [0.8, "#0000"],
      [1, "#0003"],
    ])
      grad.addColorStop(s, v);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, front);
    const lightFalloff = ctx.createLinearGradient(0, 0, 0, front);
    lightFalloff.addColorStop(0, "#29150837");
    lightFalloff.addColorStop(0.11, "#fff1");
    lightFalloff.addColorStop(0.71, "#0000");
    lightFalloff.addColorStop(1, "#1d110c47");
    ctx.fillStyle = lightFalloff;
    ctx.fillRect(0, 0, W, front);
    ctx.fillStyle = "#fff9da";
    ctx.fillRect(0, front, W, H - front);
    ctx.fillStyle = p.stock ? "#ffdc39" : "#e64134";
    ctx.fillRect(1, front, 75, 46);
    ctx.fillStyle = "#101716";
    ctx.textAlign = "center";
    ctx.font = "900 27px Arial";
    ctx.fillText(p.stock ? "₹" + p.price : "OUT", 38, 242, 68);
    ctx.font = "bold 15px Arial";
    ctx.fillText(p.name, 133, 230, 103);
    ctx.font = "13px Arial";
    ctx.fillText(p.unit, 133, 246, 100);
    ctx.restore();
  }
  function thumb(id) {
    const { x, y } = styles[id],
      d = surface(144, 176);
    d.drawImage(
      ctx.canvas,
      x * scale,
      y * scale,
      W * scale,
      front * scale,
      0,
      0,
      144,
      176,
    );
    d.canvas.style.width = "42px";
    d.canvas.style.height = "51px";
    d.canvas.style.borderRadius = "4px";
    return d.canvas;
  }
  return { styles, canvas: ctx.canvas, scale, thumb };
}

