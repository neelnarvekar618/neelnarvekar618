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
  view = "queue";
  $("branch").replaceChildren();
  $("dash").hidden = $("out").hidden = true;
  $("login").hidden = false;
  $("panel").replaceChildren();
  $("key").value = "";
}
function error(e) {
  $("notice").textContent = e.message;
}
let stockPage = 0,
  previousFilter = "";
$("prevStock").onclick = () => {
  stockPage--;
  draw();
};
$("nextStock").onclick = () => {
  stockPage++;
  draw();
};
let revision = 0;
$("branch").onchange = () => load($("branch").value).catch(error);
async function load(branch = data?.branch) {
  const seq = ++revision;
  const result = await request(
    "dashboard" + (branch ? "?branch=" + encodeURIComponent(branch) : ""),
  );
  if (seq !== revision) return;
  data = result;
  $("branch").replaceChildren(
    ...data.branches.map(
      (x) => new Option(x.name, x.id, false, x.id === data.branch),
    ),
  );
  document.querySelector("header span").textContent =
    "/ " + $("branch").selectedOptions[0].textContent;
  const limited = ["picker", "driver"].includes(data.role);
  document
    .querySelectorAll("nav button")
    .forEach((b) => (b.hidden = limited && b.dataset.view !== "queue"));
  if (limited) view = "queue";

  $("login").hidden = true;
  $("dash").hidden = $("out").hidden = false;
  $("mode").textContent = data.demo
    ? "DEMO · SIMULATED PAYMENTS"
    : "PAY ON HANDOVER";
  $("mode").textContent +=
    " · " + data.role + " · " + data.database + " · " + data.cache;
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
  $("tools").hidden = view !== "inventory";
  $("stockPages").hidden = true;
  if (view === "inventory") {
    const list = filtered();
    $("summary").textContent =
      list.length +
      " products · " +
      list.reduce((s, p) => s + p.stock, 0) +
      " packs · ₹" +
      list.reduce((s, p) => s + p.stock * p.price, 0).toLocaleString("en-IN") +
      " retail value";
    const filter = JSON.stringify([
      data.branch,
      $("search").value,
      $("category").value,
      $("stockFilter").value,
    ]);
    if (filter !== previousFilter) stockPage = 0;
    previousFilter = filter;
    const last = Math.max(0, Math.ceil(list.length / 50) - 1);
    stockPage = Math.max(0, Math.min(stockPage, last));
    $("stockPages").hidden = !last;
    $("prevStock").disabled = stockPage === 0;
    $("nextStock").disabled = stockPage === last;
    $("stockPage").textContent =
      "Page " + (stockPage + 1) + " of " + (last + 1);
    rows = list
      .slice(stockPage * 50, stockPage * 50 + 50)
      .map(
        (p) =>
          `<article class="product">${p.id >= 24 ? pack(p.name, p.category, p.id, "thumb") : `<div class="thumb" aria-hidden="true" style="background-image:url(${p.id < 8 ? "mart" : "more"}.webp);background-position:${((p.id % 4) * 100) / 3}% ${((p.id < 8 ? Math.floor(p.id / 4) + 2 : Math.floor((p.id - 8) / 4)) * 100) / 3}%"></div>`}<div><small>SKU ${sku(p.id)}</small><p><b>${p.name}</b> · ${p.unit}</p><span class="badge ${p.stock === 0 ? "out" : p.stock <= 5 ? "low" : ""}">${p.stock === 0 ? "Sold out" : p.stock <= 5 ? "Low stock" : "In stock"}</span></div><label>Price ₹<input aria-label="Price for ${p.name}" type=number min=1 max=100000 value="${p.price}"></label><label>Available<input aria-label="Stock for ${p.name}" type=number min=0 max=100000 value="${p.stock}"></label><button data-item="${p.id}">Save</button><button class="receive" data-receive="${p.id}">+ Receive</button></article>`,
      );
  }
  if (view === "activity") {
    rows = events.map((e) => {
      const d = JSON.parse(e.detail);
      const movement = (d.movement || [])
        .map(
          ({ id, delta }) =>
            products[id].name + " " + (delta > 0 ? "+" : "") + delta,
        )
        .join(" · ");
      const description =
        e.action === "stock"
          ? `${products[d.id].name} · ${d.before ?? "—"} → ${d.stock} packs · ₹${d.price}`
          : "MR–" + d.code;
      return `<article><div><small>${e.actor} · ${stamp(e.at)} IST</small><p><b>${e.action}</b> · ${escapeText(description)}</p></div><div>${escapeText(movement)}</div></article>`;
    });
  }
  if (view === "queue")
    rows = orders.map((o) => {
      let next = {
        Scheduled: "Packing",
        Packing: "Ready",
        Ready: o.delivery ? "Dispatch" : "Collected",
        "Out for delivery": "Delivered",
      }[o.status];
      if (
        (data.role === "driver" && next !== "Delivered") ||
        (data.role === "picker" && !["Packing", "Ready"].includes(next))
      )
        next = null;
      const canCancel = ["central", "manager"].includes(data.role);
      const items = o.items
        .map((q, i) => (q ? q + " × " + products[i].name : ""))
        .filter(Boolean);
      return `<article><div><small>${stamp(o.time)} IST · ${o.delivery ? "Delivery" : "Pickup"}</small><p><b>MR–${o.code} · ${o.status}</b></p><p>${items.join(", ")}</p>${o.delivery ? `<p>${escapeText(o.delivery)} · ${data.branches.find((x) => x.id === o.branch).pin}</p><small>Fee ₹${o.fee} · Driver ${escapeText(o.driver || "unassigned")}</small><br>` : ""}<b>₹${o.amount} · ${o.method === "razorpay" ? "Test · " + o.payment : o.method === "store" ? "Pay at handover" : "Demo " + o.method.toUpperCase()}</b></div>${canCancel && (next || o.payment === "pending") ? `<button class=cancel data-code="${o.code}" data-status="Cancelled">Cancel</button>` : ""}${next ? `<button data-code="${o.code}" data-status="${next}">${next === "Collected" ? "Confirm collection" : "Mark " + next}</button>` : ""}</article>`;
    });
  const query = $("search").value.toLowerCase();
  $("panel").innerHTML =
    rows
      .filter(
        (row) =>
          view === "inventory" ||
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
    const { item, code, status, receive } = b.dataset;
    if (receive !== undefined) {
      const input = b.parentElement.querySelectorAll("input")[1];
      const count = prompt("How many packs arrived?");
      if (count === null) return;
      if (
        !/^[1-9]\d{0,4}$/.test(count) ||
        !Number.isInteger(input.valueAsNumber) ||
        input.valueAsNumber + Number(count) > 100000
      )
        throw Error("Enter a positive whole number within the stock limit.");
      input.valueAsNumber += Number(count);
      $("notice").textContent = "Review the new count and click Save.";
      return;
    }
    if (item !== undefined) {
      const [price, stock] = b.parentElement.querySelectorAll("input");
      await request("stock", {
        branch: data.branch,
        id: +item,
        price: price.valueAsNumber,
        stock: stock.valueAsNumber,
        revision: data.products[item].revision,
      });
    } else {
      if (
        status === "Cancelled" &&
        !confirm("Cancel this order and restore stock?")
      )
        return;
      if (
        ["Collected", "Delivered"].includes(status) &&
        !confirm("Confirm payment and handover?")
      )
        return;
      const driver =
        status === "Dispatch" ? prompt("Driver username") : undefined;
      if (driver === null) return;
      await request("change", { branch: data.branch, code, status, driver });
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

function sku(i) {
  return "MR-" + String(i + 1).padStart(3, "0");
}
function filtered() {
  const q = $("search").value.trim().toLowerCase(),
    c = $("category").value;
  return data.products.filter(
    (p) =>
      (!c || +c === p.category) &&
      (p.name + " " + sku(p.id)).toLowerCase().includes(q) &&
      {
        all: true,
        out: p.stock === 0,
        low: p.stock > 0 && p.stock <= 5,
        available: p.stock > 0,
      }[$("stockFilter").value],
  );
}
$("category").onchange = $("stockFilter").onchange = draw;
$("export").onclick = () => {
  const rows = [
    ["SKU", "Product", "Pack", "Price INR", "Available", "Retail value INR"],
    ...filtered().map((p) => [
      sku(p.id),
      p.name,
      p.unit,
      p.price,
      p.stock,
      p.stock * p.price,
    ]),
  ];
  const csv = rows
    .map((r) =>
      r.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(","),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "MR-Mart-Inventory.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
