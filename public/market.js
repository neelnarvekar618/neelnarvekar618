import { labels, names } from "./labels.js";
import { build, zones } from "./aisle.js";
const $ = (id) => document.getElementById(id);
const embedded = parent !== window && location.pathname === "/roam";
if (embedded) {
  document.body.classList.add("embedded");
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (!a) return;
    e.preventDefault();
    parent.postMessage(
      a.hash === "#basket"
        ? "checkout"
        : a.pathname === "/shop"
          ? "list"
          : "exit",
      location.origin,
    );
  });
}
const panel = $("panel"),
  content = $("contents");
let products,
  shop,
  delivery,
  art,
  view,
  selected,
  cart = {},
  saved = [],
  timer,
  added;
const money = (n) => "₹" + Number(n.toFixed(2)).toLocaleString("en-IN");
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
function message(text, warn = false) {
  clearTimeout(timer);
  $("toast").classList.toggle("warn", warn);
  $("toast").textContent = text;
  $("toast").hidden = false;
  timer = setTimeout(() => ($("toast").hidden = true), 2200);
}
function focus(p) {
  selected = p;
  $("hint").hidden = !!p;
  $("pick").hidden = !p;
  if (!p) return;
  $("thumb").replaceChildren(art.thumb(p.id));
  $("name").textContent = p.name;
  $("price").textContent =
    money(p.price) +
    " · " +
    p.unit +
    (cart[p.id] ? " · " + cart[p.id] + " in cart" : "");
  $("add").textContent = !p.stock
    ? "Sold out"
    : (cart[p.id] || 0) >= p.stock
      ? "Stock limit"
      : added === p.id
        ? "Added ✓"
        : "+ Add";
  $("add").disabled = (cart[p.id] || 0) >= Math.min(99, p.stock);
}
function chosen() {
  return products.filter((p) => cart[p.id]);
}
function refresh(pick) {
  const list = chosen(),
    ids = [];
  for (const p of list)
    for (let i = 0; i < Math.min(cart[p.id], 12); i++) ids.push(p.id);
  if (pick) {
    ids.splice(ids.lastIndexOf(pick.id), 1);
    ids.push(pick.id);
    view.fly(pick, ids);
  } else view.basket(ids);
  const count = list.reduce((n, p) => n + cart[p.id], 0);
  const sum = list.reduce((n, p) => n + p.price * cart[p.id], 0);
  $("count").textContent = count;
  $("total").textContent = money(sum);
  focus(selected);
  return sum;
}
function restore() {
  const prev = read("mrmartVashi");
  cart = {};
  saved = Array.isArray(prev?.[1]) ? prev[1] : [];
  for (const { id } of products) {
    const qty = prev?.[0]?.[id];
    if (Number.isInteger(qty) && qty > 0 && qty <= 99) cart[id] = qty;
  }
  refresh();
}
function change(p, delta, fly = false) {
  const q = cart[p.id] || 0;
  view.stop();
  if (delta > 0 && q >= Math.min(99, p.stock))
    return message("No more available at " + shop.name, true);
  if (q + delta > 0) cart[p.id] = q + delta;
  else delete cart[p.id];
  try {
    localStorage.mrmartVashi = JSON.stringify([cart, saved]);
  } catch {
    cart[p.id] = q;
    return message("Enable site storage to save your basket", true);
  }
  added = fly ? p.id : null;
  refresh(fly ? p : null);
  if (fly) {
    message(p.name + " added to your cart");
    setTimeout(() => {
      if (added === p.id) {
        added = null;
        focus(selected);
      }
    }, 1050);
  }
}
function open(title) {
  view.stop();
  view.keys.clear();
  panel.querySelector("h2").textContent = title;
  content.replaceChildren();
  if (!panel.open) panel.showModal();
}
function element(parent, tag, text, cls = "") {
  const el = document.createElement(tag);
  el.className = cls;
  if (text) el.textContent = text;
  parent.append(el);
  return el;
}
function button(parent, text, action, cls = "") {
  const b = element(parent, "button", text, cls);
  b.onclick = action;
  return b;
}
function line(parent, p) {
  const row = element(parent, "div", "", "line");
  const preview = button(row,"",()=>inspectPack(p),"previewPack");
  preview.setAttribute("aria-label","Inspect "+p.name);
  preview.append(art.thumb(p.id));
  const info = element(row, "div");
  element(info, "b", p.name);
  element(
    info,
    "small",
    p.unit + " · " + money(p.price) + (p.stock ? "" : " · Sold out"),
  );
  return row;
}
function basket() {
  open("Your cart");
  const items = chosen();
  if (!items.length) {
    element(content, "p", "Pick a product from a shelf to add it here.");
    button(content, "Find products", find, "cta");
    return;
  }
  for (const p of items) {
    const row = line(content, p);
    const qty = element(row, "div", "", "qty");
    for (const delta of [-1, 1]) {
      const b = button(qty, delta === 1 ? "+" : "−", () => {
        const scroll = panel.scrollTop;
        change(p, delta);
        basket();
        panel.scrollTop = scroll;
      });
      b.setAttribute("aria-label", (delta === 1 ? "Add " : "Remove ") + p.name);
      if (delta === -1) element(qty, "span", cart[p.id]);
      else b.disabled = cart[p.id] >= Math.min(99, p.stock);
    }
  }
  const sum = items.reduce((n, p) => n + p.price * cart[p.id], 0);
  const fee = delivery ? shop.fee : 0;
  const row = element(content, "div", "", "summary");
  element(row, "span", shop.name + (delivery ? " delivery" : " pickup"));
  element(row, "b", fee ? money(fee) : "Free");
  element(content, "a", "Review & checkout · " + money(sum + fee), "cta").href =
    "/#basket";
}
function find() {
  open("Find products");
  const input = element(content, "input");
  input.type = "search";
  input.placeholder = "Search " + products.length + " products";
  input.setAttribute("aria-label", "Search products");
  const results = element(content, "div");
  results.id = "results";
  function locate(p) {
    panel.close();
    view.locate(p);
    focus(p);
  }
  function render(category) {
    results.replaceChildren();
    const query = input.value.trim().toLowerCase();
    if (!query && category === undefined) {
      button(
        results,
        "Aisle entrance",
        () => {
          panel.close();
          view.reset();
        },
        "group",
      );
      element(
        results,
        "p",
        "Choose a department, then Locate to jump to its shelf.",
      );
      names.forEach((name, i) => {
        const b = button(results, name, () => render(i), "group");
        element(
          b,
          "small",
          products.filter((p) => p.category === i).length + " items →",
        );
      });
    } else {
      if (category !== undefined)
        button(results, "← All departments", () => render(), "group");
      const list = products.filter((p) =>
        category !== undefined
          ? p.category === category
          : p.name.toLowerCase().includes(query),
      );
      if (!list.length)
        element(results, "p", "No matches. Try another product name.");
      let cursor = 0;
      function more() {
        for (const p of list.slice(cursor, cursor + 40)) {
          const row = line(results, p);
          button(row, "Locate · " + String(1+zones.findIndex(z=>z.includes(p.category))).padStart(2,"0"), () => locate(p));
        }
        cursor += 40;
        if (cursor < list.length) {
          const next = button(
            results,
            "Show more · " + (list.length - cursor) + " left",
            () => {
              next.remove();
              more();
            },
            "group",
          );
        }
      }
      more();
    }
    results.scrollTop = 0;
  }
  input.oninput = () => render();
  render();
  input.focus();
}
function help() {
  open("Shopping in 3D");
  for (const t of [
    "Auto walk takes you through all 16 aisles. Drag or steer to take control. Cross between aisles at either end. Turn back toward the entrance for billing.",
    "Tap a product for a close-up. Drag to rotate. Aim at a product and press Add for quick shopping. The cart and prices are shared with the regular store.",
    "Keyboard controls · WASD to walk, Q/E to turn, R/F to look up or down, Space to pick, and C for your cart.",
  ])
    element(content, "p", t);
  button(
    content,
    "Return to aisle entrance",
    () => {
      panel.close();
      view.reset();
    },
    "cta",
  );
  element(content, "a", "Shop in list view", "cta").href = "/shop";
}
function controls() {
  $("thumb").onclick=()=>selected && inspectPack(selected);
  $("thumb").style.cursor="zoom-in";
  $("close").onclick = () => panel.close();
  $("find").disabled = $("cart").disabled = false;
  $("find").onclick = find;
  $("cart").onclick = basket;
  $("help").onclick = help;
  $("add").onclick = () => selected && change(selected, 1, true);
  const key = (e) =>
    ({ ArrowLeft: "q", ArrowRight: "e", ArrowUp: "w", ArrowDown: "s" })[
      e.key
    ] || e.key.toLowerCase();
  window.onkeydown = (e) => {
    if (panel.open || e.altKey || e.ctrlKey || e.metaKey) return;
    const k = key(e);
    if (k === " " && e.target.tagName !== "BUTTON") {
      e.preventDefault();
      if (selected && !e.repeat) change(selected, 1, true);
    } else if (k === "c") basket();
    else if (/^[wasdqerf]$/.test(k)) {
      e.preventDefault();
      view.keys.add(k);
    }
  };
  window.onkeyup = (e) => view.keys.delete(key(e));
  for (const b of document.querySelectorAll("[data-key]")) {
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      view.keys.add(b.dataset.key);
    };
    b.onlostpointercapture =
      b.onpointerup =
      b.onpointercancel =
        () => view.keys.delete(b.dataset.key);
  }
  window.onblur = () => view.keys.clear();
  window.onstorage = (e) => {
    if (e.key === "mrStore" || !e.key) location.reload();
    else if (e.key === "mrmartVashi") {
      restore();
      if (panel.open) panel.close();
    }
  };
  window.onpageshow = (e) => {
    if (e.persisted) location.reload();
  };
}
function fail(text) {
  $("load").hidden = false;
  $("load").querySelector("h2").textContent = text;
  $("controls").hidden = true;
}
async function start() {
  const branch = read("mrStore");
  const id =
    Array.isArray(branch) && /^[a-z][a-z0-9-]{1,30}$/.test(branch[0])
      ? branch[0]
      : "vashi";
  const response = await fetch("/api/store?branch=" + encodeURIComponent(id));
  if (!response.ok) throw Error("Could not load this store");
  const data = await response.json();
  shop = data.branches.find((b) => b.id === data.branch);
  delivery = branch?.[1] === true;
  products = data.products;
  $("branch").textContent = shop.name + (data.demo ? " · Demo" : "");
  const canvas = $("scene");
  canvas.addEventListener("webglcontextlost", () =>
    fail("3D paused. Reload to resume."),
  );
  art = labels(products.slice(0, 600));
  const thumb = art.thumb;
  art.thumb = (id) => (id < 600 ? thumb(id) : labels([products[id]]).thumb(id));
  const selector = $("aisleSelect");
  const titles = ["Breakfast","Fresh food","Staples","Rice + nuts","Pulses","Flours","Spices + sauces","Namkeen","Chocolate","Cereal + juice","Frozen","Cleaning","Hair + bath","Care + stationery","Kitchen","Linen + clothes"];
  zones.forEach((zone,i) => selector.add(new Option(
    String(i+1).padStart(2,"0")+" · "+titles[i], i)));
  selector.onchange = () => view.enter(selector.selectedIndex);
  $("previous").onclick = () => view.enter((selector.selectedIndex+zones.length-1)%zones.length);
  $("next").onclick = () => view.enter((selector.selectedIndex+1)%zones.length);
  const requested = Number(new URLSearchParams(location.search).get("zone"));
  view = build(canvas, products, art, {
    walking(active) {
      $("tour").textContent = active ? "Pause walk" : "Auto walk";
      $("tour").setAttribute("aria-pressed", String(active));
    },
    billing(near) {
      $("billing").hidden = !near;
    },
    initial: Number.isInteger(requested) && zones[requested] ? requested : 0,
    aisle(index) {
      selector.selectedIndex = index;
    },
    focus,
    pick: inspectPack,
  });
  $("tour").onclick = () => view.toggle();
  $("billing").onclick = basket;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) view.stop();
  });
  restore();
  controls();
  $("dot").hidden = false;
  $("load").hidden = true;
  $("controls").hidden = false;
}
start().catch((e) => {
  console.error(e);
  fail(
    /webgl/i.test(e.message)
      ? "3D needs WebGL 2 on this device"
      : "Could not load the aisle",
  );
});


function inspectPack(p) {
  open(p.name);
  panel.scrollTop = 0;
  const stage = element(content,"div","","studio");
  const model = element(stage,"div","","packModel");
  const sheet = labels([p],4);
  const style = sheet.styles[p.id];
  const round = style.bottle || style.jar;
  model.classList.add(round?"roundPack":style.bag?"softPack":"boxPack");
  model.style.setProperty("--tone",style.color);
  const face = element(model,"canvas","","face frontPack");
  face.width=768;
  face.height=840;
  face.getContext("2d").drawImage(sheet.canvas,0,0);
  const back = element(model,"div","","face backPack");
  element(back,"small","MR MART  /  PRODUCT DETAILS");
  element(back,"strong",p.name);
  element(back,"span",names[p.category]);
  element(back,"b",p.unit+" · "+money(p.price));
  element(back,"small",p.stock?"In stock":"Sold out");
  for(const side of ["leftPack","rightPack"]) element(model,"div",p.unit,"face "+side);
  let angle=0, startX=0, origin=0, startY=0, dx=0, dy=0;
  const rotate = n => {angle=n;model.style.transform="rotateY("+n+"deg)"};
  stage.onpointerdown=e=>{
    stage.setPointerCapture(e.pointerId);
    startX=e.clientX;startY=e.clientY;origin=angle;
  };
  stage.onpointermove=e=>{
    if(!stage.hasPointerCapture(e.pointerId))return;
    if(stage.classList.contains("magnify")){
      const cap=(v,max)=>Math.min(max,Math.max(-max,v));
      dx=cap(dx+e.clientX-startX,model.offsetWidth*.65);
      dy=cap(dy+e.clientY-startY,model.offsetHeight*.65);
      model.style.translate=dx+"px "+dy+"px";
      startX=e.clientX;startY=e.clientY;
    } else rotate(origin+(e.clientX-startX)*1.4);
  };
  stage.onpointerup=e=>{if(Math.abs(e.clientX-startX)>4)rotate(Math.round(angle/90)*90)};
  const tools=element(content,"div","","inspectTools");
  button(tools,"Front",()=>rotate(0));
  button(tools,"Back",()=>rotate(180));
  const zoom=button(tools,"2× zoom",()=>{
    const large=stage.classList.toggle("magnify");
    dx=dy=0;
    model.style.translate="0px 0px";
    tip.textContent=(large?"Drag to pan":"Drag to rotate")+" · Illustrated demo packaging";
    zoom.textContent=large?"Fit pack":"2× zoom";
    zoom.setAttribute("aria-pressed",String(large));
  });
  const tip=element(content,"small","Drag to rotate · Illustrated demo packaging");
  const bar=element(content,"div","","inspectTools");
  element(bar,"strong",p.unit+" · "+money(p.price));
  const add=button(bar,p.stock?"Add to trolley":"Sold out",()=>{
    panel.close(); change(p,1,true);
  },"cta");
  add.disabled=(cart[p.id]||0)>=Math.min(99,p.stock);
}

if (matchMedia("(pointer: coarse)").matches) {
  const pad=$("pad");
  const stick=element(pad,"div","","joystick");
  stick.setAttribute("aria-label","Drag to move");
  const knob=element(stick,"span");
  function steer(e) {
    if(!stick.hasPointerCapture(e.pointerId)) return;
    const r=stick.getBoundingClientRect();
    const x=e.clientX-r.left-r.width/2, y=e.clientY-r.top-r.height/2;
    const ratio=30/Math.max(30,Math.hypot(x,y));
    knob.style.transform="translate("+x*ratio+"px,"+y*ratio+"px)";
    for(const [key,v] of [["a",-x],["d",x],["s",y],["w",-y]])
      if(v*ratio>9) view.keys.add(key); else view.keys.delete(key);
  }
  stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);steer(e)};
  stick.onpointermove=steer;
  stick.onlostpointercapture=()=>{knob.style.transform="";for(const k of "wasd")view.keys.delete(k)};
}
