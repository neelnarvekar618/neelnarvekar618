const groups = [
  ["Fruits & Vegetables", 0, 1],
  ["Dairy, Bread & Eggs", 2, 3],
  ["Rice & Grains", 4],
  ["Atta & Flour", 4],
  ["Dal & Pulses", 4],
  ["Cooking Oil & Ghee", 6],
  ["Masala & Spices", 5],
  ["Snacks & Biscuits", 7, 11],
  ["Beverages", 8, 10],
  ["Bakery Products", 3],
  ["Breakfast Cereals", 9],
  ["Nuts & Seeds", 14],
];
const group = params.has("group") ? Number(params.get("group")) : -1;
function belongs(i, g) {
  const [name, , , , c] = P[i];
  if (
    (g === 2 && c === 15) ||
    (g === 3 && c === 17) ||
    (g === 4 && c === 16) ||
    (g === 6 && c === 18) ||
    (g === 7 && c === 19) ||
    (g === 8 && c === 22) ||
    (g === 10 && c === 21) ||
    (g === 11 && c === 34)
  )
    return true;
  if (!groups[g]?.slice(1).includes(c)) return false;
  if (g === 3) return /flour|atta|besan|maida/i.test(name);
  if (g === 4) return /dal|chana|peas|moong|rajma/i.test(name);
  return g !== 2 || (!belongs(i, 3) && !belongs(i, 4));
}
function departments() {
  if ($("departments").children.length) return;
  $("departments").innerHTML =
    '<a href="/">Home</a><a href="/shop">Shop all</a><button data-roam="1">Roam the store</button><a href="/categories">Categories</a><a href="/offers">Offers</a><a href="/recipes">Recipes</a><button onclick="orders()">My orders</button><button onclick="listEditor()">My weekly list</button>';
  document.querySelectorAll("#departments a,#bottomNav a").forEach((a) => {
    if (a.pathname === route) a.setAttribute("aria-current", "page");
  });
  const aisles =
    route === "/categories"
      ? C.map((_, i) => i)
      : [0, 1, 2, 3, 4, 5, 7, 8, 15, 24, 25, 27, 29, 31, 32, 33];
  $("cats").innerHTML = aisles
    .map(
      (i) =>
        `<a class="tile" href="/category/${i}" style="--tint:${["#def2cd", "#ffe2d2", "#daedf8", "#ffedc3", "#ede5fa", "#ffe6bf", "#fbebbe", "#fae1d9", "#d9f1ec"][i % 9] || "#f5eedb"}">${pic([4, 5, 2, 3, 6][i] ?? P.findIndex((p) => p[4] === i))}<span>${C[i]}</span></a>`,
    )
    .join("");
  if (groups[group] && route === "/shop")
    document.querySelector(".pageHead h1").textContent = groups[group][0];
}
function buy(i) {
  if (!cart[i]) change(i, 1);
  if (cart[i]) basket();
}
function mini(i) {
  return `<article><a href="/product/${i}">${pic(i)}<h3>${P[i][0]}</h3></a><small>${P[i][1]}</small><div class="row between"><strong>₹${P[i][2]}</strong>${step(i)}</div><button class=buy onclick="buy(${i})">Buy now</button></article>`;
}
function shelves() {
  $("shelves").innerHTML =
    '<div class="promos"><a href="/category/14">Nuts & seeds</a><a href="/category/9">Breakfast shelf</a><a href="/offers">Weekly deals</a></div>' +
    [
      ["Fresh Fruits & Vegetables", 0],
      ["Today’s Special Deals", -1],
      ["Daily Essentials", 2],
      ["Milk, Bread & Eggs", 1],
      ["Snacks & Biscuits", 7],
      ["Tea & Beverages", 8],
    ]
      .map(
        ([title, g]) =>
          `<div class="row between heading"><h2>${title}</h2><a href="${g < 0 ? "/offers" : "/shop?group=" + g}">View all →</a></div><div class=rail>${P.map(
            (_, i) => i,
          )
            .filter((i) => stock[i] && (g < 0 ? P[i][3] : belongs(i, g)))
            .slice(0, 10)
            .map(mini)
            .join("")}</div>`,
      )
      .join("");
}
let staples = [2, 3, 1],
  budget = 0,
  promptInstall;
try {
  const items = JSON.parse(localStorage.martList || "null");
  if (
    Array.isArray(items) &&
    items.length &&
    items.every((i) => Number.isInteger(i) && i >= 0 && i < 4600)
  )
    staples = [...new Set(items)];
  budget = Number(localStorage.martBudget) || 0;
} catch {}
function budgetLine() {
  return budget
    ? `<p class="meter">₹${sum} / ₹${budget} · ₹${Math.abs(budget - sum)} ${sum > budget ? "over budget" : "left"}<progress max="${budget}" value="${sum}"></progress></p>`
    : "";
}
function weekly() {
  if (!$("weekly")) return;
  const missing = staples.filter((i) => !cart[i] && stock[i]);
  $("weekly").innerHTML =
    `<div class="row between"><h2>Weekly list</h2><button onclick="listEditor()">Edit list</button></div><div class="quickRows">${staples
      .slice(0, 3)
      .map(
        (i) =>
          `<div class="quick">${pic(i)}<div><b>${P[i][0]}</b><small>${P[i][1]} · ₹${P[i][2]}</small></div>${step(i)}</div>`,
      )
      .join(
        "",
      )}</div><button class="fillList" onclick="fillList()">${missing.length ? "Add missing items · ₹" + missing.reduce((a, i) => a + P[i][2], 0) : "Review basket"}</button><button class="budget" onclick="listEditor()">${budget ? budgetLine() : "Set a shopping budget →"}</button>`;
}
function fillList() {
  for (const i of staples) if (stock[i] && !cart[i]) cart[i] = 1;
  render();
  basket();
  if (staples.some((i) => !stock[i]))
    m.querySelector("h2").after("Sold out items skipped. ");
}
function listEditor() {
  if (!P.length) return;
  const draft = new Set(staples);
  show(
    "My weekly list",
    `<p>Search to add any item. The first 80 matches and your selections appear below. Restock adds one pack of each missing item.</p><label>Basket budget (₹)<input id=limit type=number min=0 max=100000 step=1 placeholder="Optional" value="${budget || ""}"></label><input type=search id=lookup placeholder="Search 4,600 items to add"><div id=options></div><button class=pill id=saveList></button><button class=link id=restock>Save & restock</button>`,
  );
  function refreshList() {
    const term = $("lookup").value.toLowerCase();
    $("options").innerHTML = P.map((p, i) => i)
      .filter((i) => P[i][0].toLowerCase().includes(term))
      .sort((a, b) => Number(draft.has(b)) - Number(draft.has(a)))
      .slice(0, Math.max(80, draft.size + 20))
      .map(
        (i) =>
          `<label><input type=checkbox value="${i}" ${draft.has(i) ? "checked" : ""}>${P[i][0]} · ₹${P[i][2]}</label>`,
      )
      .join("");
    update();
  }
  function update() {
    const total = [...draft].reduce((s, i) => s + P[i][2], 0);
    $("saveList").textContent = "Save " + draft.size + " items · ₹" + total;
    $("restock").disabled = $("saveList").disabled = !draft.size;
  }
  $("lookup").oninput = refreshList;
  $("options").onchange = (e) => {
    draft[e.target.checked ? "add" : "delete"](+e.target.value);
    update();
  };
  function commit(add) {
    if (!$("limit").reportValidity()) return;
    staples = [...draft];
    budget = Number($("limit").value);
    try {
      localStorage.martList = JSON.stringify(staples);
      localStorage.martBudget = budget;
    } catch {}
    m.close();
    render();
    if (add) fillList();
  }
  $("saveList").onclick = () => commit(false);
  $("restock").onclick = () => commit(true);
  refreshList();
}
function profile() {
  show(
    "My account",
    `<button class=pill onclick="orders()">My orders</button><button class=pill onclick="location.assign('/saved')">Saved items</button><button class=pill onclick="installApp()">Install app</button><button class=pill onclick="document.getElementById('account').click()">${signedIn ? "Log out" : "Log in"}</button>`,
  );
}
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  promptInstall = event;
});
async function installApp() {
  if (promptInstall) {
    const event = promptInstall;
    promptInstall = null;
    m.close();
    await event.prompt();
    return;
  }
  show(
    "Install MR MART",
    "<p>On iPhone, open Safari’s Share menu and select Add to Home Screen.</p><p>On Android or desktop, choose Install app or Add to Home screen in your browser menu if available.</p>",
  );
}
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
const walk = document.createElement("dialog");
walk.id = "walk";
walk.setAttribute("aria-label", "Roam MR MART");
document.body.append(walk);
if (route === "/") {
  $("roam").hidden = false;
  $("walkRows").style.cssText = "max-height:260px;overflow:auto";
  import("/floor.js").then(({zones}) => zones.forEach((departments, index) => {
    const row = document.createElement("button");
    row.dataset.roam = index;
    row.innerHTML =
      "<b>" +
      String(index+1).padStart(2,"0") +
      "</b><span>" +
      departments.map((i) => C[i]).join(" · ") +
      "</span>" +
      icon("arrow");
    $("walkRows").append(row);
  }));
} else $("roam").remove();
function finishWalk(action) {
  if (!walk.open) return;
  walk.close();
  walk.replaceChildren();
  try {
    const items = JSON.parse(localStorage.mrmartVashi);
    if (items?.[0] && typeof items[0] === "object" && Array.isArray(items[1]))
      [cart, saved] = items;
  } catch {}
  render();
  if (action === "checkout") basket();
  if (action === "list") location.assign("/shop");
}
walk.oncancel = (e) => {
  e.preventDefault();
  finishWalk();
};
document.addEventListener("click", (e) => {
  const trigger = e.target.closest("[data-roam]");
  if (!trigger || walk.open) return;
  const frame = document.createElement("iframe");
  frame.title = "3D grocery aisles";
  frame.src = "/roam?zone=" + trigger.dataset.roam;
  const exit = document.createElement("button");
  exit.textContent = "×";
  exit.setAttribute("aria-label", "Exit store");
  exit.onclick = () => finishWalk();
  walk.replaceChildren(frame, exit);
  walk.showModal();
  frame.focus();
});
window.addEventListener("message", (e) => {
  if (
    !walk.open ||
    e.origin !== location.origin ||
    e.source !== walk.querySelector("iframe")?.contentWindow
  )
    return;
  if (["checkout", "exit", "list"].includes(e.data)) finishWalk(e.data);
});
initialStore()
  .then(() => {
    if (location.hash === "#basket") {
      history.replaceState(null, "", location.pathname + location.search);
      basket();
    }
  })
  .catch(problem);
