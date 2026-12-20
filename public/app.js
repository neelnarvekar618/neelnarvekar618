const icons = {
  store:
    "M3 10v11h18V10M2 9l2-6h16l2 6q-2 5-5 1-2 4-5 0-3 4-5 0-3 4-5-1M9 21v-7h6v7",
  pin: "M12 22S4 14 4 9a8 8 0 1116 0q0 5-8 13M15 9a3 3 0 11-6 0 3 3 0 016 0",
  search: "M18 10a8 8 0 11-16 0 8 8 0 0116 0M16 16l6 6",
  heart: "M12 21L3 12C-2 5 7 0 12 6C17 0 26 5 21 12Z",
  bag: "M4 7H20L21 21H3ZM8 9V6a4 4 0 018 0v3",
  arrow: "M3 12h17m-6-6 6 6-6 6",
  close: "M5 5l14 14M19 5L5 19",
};
function icon(k) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    icons[k] +
    '"/></svg>'
  );
}
document
  .querySelectorAll("i")
  .forEach((i) => (i.outerHTML = icon(i.dataset.i)));
const $ = (x) => document.getElementById(x),
  q = $("q"),
  m = $("modal"),
  C = ["Vegetables", "Fruits", "Dairy", "Bakery", "Staples"],
  P = [
    ["Vine Tomatoes", "500 g", 32, 40, 0],
    ["Robusta Bananas", "6 pcs", 48, 60, 1],
    ["Fresh Milk", "1 litre", 66, 0, 2],
    ["Whole Wheat Bread", "400 g", 54, 60, 3],
    ["Green Broccoli", "250 g", 65, 0, 0],
    ["Red Apples", "500 g", 120, 150, 1],
    ["Basmati Rice", "1 kg", 145, 0, 4],
    ["Brown Eggs", "6 pcs", 72, 0, 2],
  ];
let cart = {},
  saved = [],
  cat = "All",
  sum = 0,
  n = 0,
  slot = "";
try {
  [cart, saved] = JSON.parse(localStorage.mrmartVashi) || [{}, []];
} catch {}
function pic(i) {
  return (
    '<div class=pic style="background-position:' +
    ((i % 4) * 100) / 3 +
    "% " +
    (i < 4 ? 66.6667 : 100) +
    '%"></div>'
  );
}
function step(i) {
  return cart[i]
    ? '<div class=step><button aria-label="Remove one ' +
        P[i][0] +
        '" onclick="change(' +
        i +
        ',-1)">−</button><b>' +
        cart[i] +
        '</b><button aria-label="Add one ' +
        P[i][0] +
        '" onclick="change(' +
        i +
        ',1)">+</button></div>'
    : '<button class=add onclick="change(' + i + ',1)">Add ＋</button>';
}
function render() {
  n = sum = 0;
  P.forEach((p, i) => {
    n += cart[i] || 0;
    sum += p[2] * (cart[i] || 0);
  });
  $("count").textContent = n;
  $("float").innerHTML = n
    ? '<button class="pill between" onclick="basket()">' +
      n +
      " item" +
      (n > 1 ? "s" : "") +
      " · ₹" +
      sum +
      "<span>View basket " +
      icon("arrow") +
      "</span></button>"
    : "";
  $("fav").className = saved.length ? "on" : "";
  $("cats").innerHTML = C.map(
    (c, i) =>
      '<button class="tile ' +
      (cat === c ? "active" : "") +
      '" style="background:' +
      ["#e6f4db", "#ffe6dc", "#e1f2fb", "#fff0ce", "#f0e8fb"][i] +
      '" onclick="filter(C[' +
      i +
      '])">' +
      c +
      pic([4, 5, 2, 3, 6][i]) +
      "</button>",
  ).join("");
  $("title").textContent = q.value
    ? "Search results"
    : cat === "All"
      ? "Today’s picks"
      : cat === "Saved"
        ? "Saved items"
        : cat;
  $("reset").textContent = cat === "All" && !q.value ? "" : "Show all";
  $("grid").innerHTML =
    P.map(([name, unit, price, old, c], i) => {
      if (
        !(
          cat === "All" ||
          cat === C[c] ||
          (cat === "Saved" && saved.includes(i))
        ) ||
        !(name + " " + C[c])
          .toLowerCase()
          .includes(q.value.trim().toLowerCase())
      )
        return "";
      return (
        "<article>" +
        (old
          ? "<span class=discount>" +
            Math.round(100 - (price / old) * 100) +
            "% OFF</span>"
          : "") +
        '<button class="heart ' +
        (saved.includes(i) ? "on" : "") +
        '" aria-label="Save ' +
        name +
        '" aria-pressed="' +
        saved.includes(i) +
        '" onclick="save(' +
        i +
        ')">' +
        icon("heart") +
        "</button>" +
        pic(i) +
        "<h3>" +
        name +
        "</h3><small>" +
        unit +
        '</small><div class="row between"><strong>₹' +
        price +
        (old ? " <s>₹" + old + "</s>" : "") +
        "</strong>" +
        step(i) +
        "</div></article>"
      );
    }).join("") ||
    "<div class=empty>" +
      (cat === "Saved"
        ? "Tap a heart to save a grocery item."
        : "No groceries matched your search.") +
      "<button class=pill onclick=\"filter('All')\">Browse all</button></div>";
  try {
    localStorage.mrmartVashi = JSON.stringify([cart, saved]);
  } catch {}
}
function save(i) {
  saved = saved.includes(i) ? saved.filter((x) => x !== i) : saved.concat(i);
  render();
}
function change(i, d) {
  cart[i] = (cart[i] || 0) + d;
  render();
  if (m.open) basket();
}
function jump() {
  $("shop").scrollIntoView({ behavior: "smooth" });
}
function filter(c) {
  q.value = "";
  cat = c;
  render();
  jump();
}
q.oninput = () => {
  cat = "All";
  render();
};
q.onkeydown = (e) => {
  if (e.key === "Enter") {
    q.blur();
    jump();
  }
};
function show(t, html) {
  m.innerHTML =
    '<div class="row between"><h2 id=mt>' +
    t +
    '</h2><button aria-label="Close" onclick="modal.close()">' +
    icon("close") +
    "</button></div>" +
    html;
  if (!m.open) m.showModal();
}
const shopBtn =
  "<button class=pill onclick=\"modal.close();filter('All')\">Start shopping</button>";
function how() {
  show(
    "Pick up at MR MART",
    "<p>Vashi, Navi Mumbai</p><div class=info><p>1. Add groceries to your basket.<br><br>2. Choose a free pickup slot. We’ll pack your groceries before you arrive.<br><br>3. Show your pickup code at the counter and pay in store.</p></div><small>Interactive demo only. No real orders are sent.</small>" +
      shopBtn,
  );
}
function basket() {
  if (!n) return show("Your basket", "<p>Your basket is empty.</p>" + shopBtn);
  show(
    "Your basket",
    P.map(([name, u, p], i) =>
      cart[i]
        ? '<div class="row between item">' +
          pic(i) +
          "<div><b>" +
          name +
          "</b><small>" +
          u +
          " · ₹" +
          p * cart[i] +
          "</small></div>" +
          step(i) +
          "</div>"
        : "",
    ).join("") +
      '<div class="row between"><b>Store pickup</b><b>Free</b></div><div class="row between"><b>Pay at pickup</b><strong>₹' +
      sum +
      '</strong></div><button class=pill onclick="pickup()">Choose pickup time ' +
      icon("arrow") +
      "</button>",
  );
}
function pickup() {
  let now = new Date(),
    opts = "";
  for (
    let t = Math.ceil((+now + 1800000) / 1800000) * 1800000;
    t < +now + 172800000;
    t += 1800000
  ) {
    let d = new Date(t + 19800000),
      h = d.getUTCHours();
    if (h < 9 || h >= 21) continue;
    opts +=
      "<option>" +
      d.toLocaleString("en-IN", {
        timeZone: "UTC",
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      }) +
      "</option>";
  }
  show(
    "Choose pickup time",
    "<p>MR MART · Vashi, Navi Mumbai</p><div class=info><label>Available pickup slots (IST)<select id=slots>" +
      opts +
      "</select></label><b>" +
      n +
      (n === 1 ? " item" : " items") +
      " · ₹" +
      sum +
      ' payable in store</b></div><small>Demo checkout. No payment or actual reservation.</small><button class=pill onclick="finish()">Confirm demo pickup</button><button class=link style="margin-top:16px" onclick="basket()">Back to basket</button>',
  );
}
function finish() {
  slot = $("slots").value;
  show(
    "Demo pickup confirmed",
    "<p>MR MART · Vashi</p><div class=info><small>Pickup code</small><h2>MR–" +
      Math.floor(1000 + Math.random() * 9000) +
      "</h2><p>" +
      slot +
      " IST<br>" +
      n +
      (n === 1 ? " item" : " items") +
      " · ₹" +
      sum +
      ' at pickup</p></div><p>This is a sample confirmation. No order was placed.</p><button class=pill onclick="modal.close()">Done</button>',
  );
  cart = {};
  render();
}
render();
