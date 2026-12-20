const $ = (id) => document.getElementById(id);
let data,
  view = "queue";
async function request(path, body) {
  const r = await fetch(
    "/api/admin/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  const value = await r.json();
  if (r.status === 401) reset();
  if (!r.ok) throw Error(value.error);
  return value;
}
function reset() {
  data = null;
  $("dash").hidden = $("out").hidden = true;
  $("login").hidden = false;
  $("panel").replaceChildren();
  $("key").value = "";
}
function error(e) {
  $("notice").textContent = e.message;
}
async function load() {
  data = await request("dashboard");
  $("login").hidden = true;
  $("dash").hidden = $("out").hidden = false;
  $("mode").textContent = data.demo
    ? "DEMO · SIMULATED PAYMENTS"
    : "VASHI · PAY AT PICKUP";
  draw();
}
function draw() {
  const { products, orders, events } = data;
  const metrics = [
    [
      "To pack",
      orders.filter((o) => ["Packing", "Scheduled"].includes(o.status)).length,
    ],
    ["Ready", orders.filter((o) => o.status === "Ready").length],
    ["Low stock", products.filter((p) => p.stock <= 5).length],
  ];
  $("stats").innerHTML = metrics
    .map(([k, v]) => `<div>${k}<strong>${v}</strong></div>`)
    .join("");
  document
    .querySelectorAll("nav button")
    .forEach((b) => b.classList.toggle("active", b.dataset.view === view));
  let rows = [];
  if (view === "inventory")
    rows = products.map(
      (p) =>
        `<article><div><b>${p.name}</b><p>${p.unit} · ${p.stock <= 5 ? "Low stock" : "In stock"}</p></div><label>Price ₹<input type=number min=1 max=100000 value="${p.price}"></label><label>Available<input type=number min=0 max=100000 value="${p.stock}"></label><button data-item="${p.id}">Save</button></article>`,
    );
  if (view === "activity")
    rows = events.map(
      (e) =>
        `<article><div><small>${e.actor} · ${stamp(e.at)}</small><p>${e.action}</p></div><div>${escapeText(e.detail)}</div></article>`,
    );
  if (view === "queue")
    rows = orders.map((o) => {
      const next = {
        Scheduled: "Packing",
        Packing: "Ready",
        Ready: "Collected",
      }[o.status];
      const items = o.items
        .map((q, i) => (q ? q + " × " + products[i].name : ""))
        .filter(Boolean);
      return `<article><div><small>${stamp(o.time)} IST</small><p><b>MR–${o.code} · ${o.status}</b></p><p>${items.join(", ")}</p><b>₹${o.amount} · ${o.method === "store" ? "Counter payment" : "Demo " + o.method.toUpperCase()}</b></div>${next ? `<button class=cancel data-code="${o.code}" data-status="Cancelled">Cancel</button><button data-code="${o.code}" data-status="${next}">${next === "Collected" ? "Confirm collection" : "Mark " + next}</button>` : ""}</article>`;
    });
  const query = $("search").value.toLowerCase();
  $("panel").innerHTML =
    rows
      .filter((row) =>
        row
          .replace(/<[^>]*>/g, " ")
          .toLowerCase()
          .includes(query),
      )
      .join("") || "<article>No matching records.</article>";
}
function escapeText(str) {
  const el = document.createElement("span");
  el.textContent = str;
  return el.innerHTML;
}
function stamp(t) {
  return new Date(t).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
}
$("login").onsubmit = async (e) => {
  e.preventDefault();
  $("notice").textContent = "";
  try {
    await request("login", { key: $("key").value });
    await load();
  } catch (e) {
    error(e);
  } finally {
    $("key").value = "";
  }
};
$("panel").onclick = async (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  b.disabled = true;
  try {
    const { item, code, status } = b.dataset;
    if (item !== undefined) {
      const [price, stock] = b.parentElement.querySelectorAll("input");
      await request("stock", {
        id: +item,
        price: price.valueAsNumber,
        stock: stock.valueAsNumber,
        revision: data.products[item].revision,
      });
    } else {
      if (
        status === "Cancelled" &&
        !confirm("Cancel this pickup and restore stock?")
      )
        return;
      if (status === "Collected" && !confirm("Confirm payment and handover?"))
        return;
      await request("change", { code, status });
    }
    await load();
    $("notice").textContent = "Saved.";
  } catch (e) {
    error(e);
  } finally {
    b.disabled = false;
  }
};
$("out").onclick = async () => {
  try {
    await request("logout", {});
    reset();
    $("notice").textContent = "";
  } catch (e) {
    error(e);
  }
};
$("refresh").onclick = () => {
  $("notice").textContent = "";
  load().catch(error);
};
$("search").oninput = draw;
document.querySelectorAll("nav button").forEach(
  (b) =>
    (b.onclick = () => {
      view = b.dataset.view;
      $("search").value = "";
      $("notice").textContent = "";
      draw();
    }),
);
load().catch((e) => {
  if ($("login").hidden) error(e);
});
