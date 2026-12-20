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
  C = ["Vegetables", "Fruits", "Dairy & eggs", "Bakery", "Staples"],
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
P.push(
  ["Table Potatoes", "1 kg", 38, 45, 0],
  ["Red Onions", "1 kg", 46, 0, 0],
  ["Carrots", "500 g", 34, 40, 0],
  ["Cucumbers", "500 g", 29, 0, 0],
  ["Green Grapes", "500 g", 75, 90, 1],
  ["Sweet Oranges", "1 kg", 96, 120, 1],
  ["Ripe Mangoes", "2 pcs", 140, 0, 1],
  ["Watermelon Wedges", "500 g", 42, 0, 1],
  ["Fresh Paneer", "200 g", 94, 110, 2],
  ["Plain Curd", "400 g", 44, 0, 2],
  ["Butter Croissants", "2 pcs", 89, 0, 3],
  ["Chocolate Muffins", "2 pcs", 72, 90, 3],
  ["Yellow Moong Dal", "500 g", 76, 0, 4],
  ["Whole Wheat Atta", "1 kg", 58, 65, 4],
  ["Cashew Nuts", "200 g", 195, 0, 4],
  ["Green Peas", "250 g", 39, 50, 0],
);
const notes = [
  "Slice for salads or cook down into a rich gravy.",
  "A mellow breakfast fruit. Peel and freeze for smoothies.",
  "Keep chilled. Serve with breakfast or use for chai.",
  "Toast with butter or layer with sliced vegetables. Contains wheat.",
  "Steam the florets and slice the stems for a stir-fry.",
  "Crisp and sweet. Keep in the fridge for a cool snack.",
  "Rinse before cooking for fluffy, separate grains.",
  "Store chilled. Cook thoroughly before serving.",
  "Roast with spices or mash into a filling for parathas.",
  "A sharp, savoury base for curries. Store somewhere dry.",
  "Grate into salads or cook with peas and cumin.",
  "Slice just before serving to keep the crunch.",
  "Chill and rinse before serving.",
  "Juice for breakfast or peel for a quick snack.",
  "Blend with curd for a thick mango lassi.",
  "Keep refrigerated and serve chilled.",
  "Soft cubes for tikka and curries. Contains milk.",
  "Serve with rice or whisk with cucumber for raita. Contains milk.",
  "Warm briefly before serving. Contains wheat and dairy.",
  "A cocoa-rich teatime treat. Contains wheat, eggs and milk.",
  "Use with rice for a comforting bowl of khichdi.",
  "Knead with warm water for soft rotis. Contains gluten.",
  "Blend into a creamy gravy. Contains tree nuts.",
  "Stir into pulao or pair with paneer.",
];
let cart = {},
  saved = [],
  cat = "All",
  sum = 0,
  n = 0,
  slot = "";
try {
  const parsed = JSON.parse(localStorage.mrmartVashi);
  if (
    parsed &&
    parsed[0] &&
    typeof parsed[0] === "object" &&
    Array.isArray(parsed[1])
  )
    [cart, saved] = parsed;
} catch {}
function pic(i) {
  if (i >= 8)
    return (
      '<div class="pic extra" style="background-position:' +
      ((i % 4) * 100) / 3 +
      "% " +
      (Math.floor((i - 8) / 4) * 100) / 3 +
      '%"></div>'
    );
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
  for (let i in cart)
    if (!P[i] || !Number.isInteger(cart[i]) || cart[i] < 0 || cart[i] > 99)
      delete cart[i];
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
  let ids = P.map((p, i) => i);
  const rank = (i) =>
    ({ asc: P[i][2], desc: -P[i][2], save: Math.min(0, P[i][2] - P[i][3]) })[
      $("sort").value
    ] || 0;
  ids.sort((a, b) => rank(a) - rank(b));
  $("grid").innerHTML =
    ids
      .map((i) => {
        const [name, unit, price, old, c] = P[i];
        if (
          !(
            cat === "All" ||
            (cat === "Deals" && old) ||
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
          '<button class=detail onclick="detail(' +
          i +
          ')">' +
          pic(i) +
          "<h3>" +
          name +
          "</h3></button><small>" +
          unit +
          '</small><div class="row between"><strong>₹' +
          price +
          (old ? " <s>₹" + old + "</s>" : "") +
          "</strong>" +
          step(i) +
          "</div></article>"
        );
      })
      .join("") ||
    "<div class=empty>" +
      (cat === "Saved"
        ? "Tap a heart to save a grocery item."
        : "No groceries matched your search.") +
      "<button class=pill onclick=\"filter('All')\">Browse all</button></div>";
  $("matches").textContent =
    $("grid").querySelectorAll("article").length + " products";
  document.body.classList.toggle("searching", !!q.value);
  try {
    localStorage.mrmartVashi = JSON.stringify([cart, saved]);
  } catch {}
}
function save(i) {
  saved = saved.includes(i) ? saved.filter((x) => x !== i) : saved.concat(i);
  render();
}
function change(i, d) {
  cart[i] = Math.min(99, (cart[i] || 0) + d);
  render();
  if (m.open) {
    if (m.dataset.detail) detail(+m.dataset.detail - 1);
    else basket();
  }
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
  window.scrollTo(0, 0);
};
q.onkeydown = (e) => {
  if (e.key === "Enter") {
    q.blur();
    jump();
  }
};
function show(t, html) {
  m.scrollTop = 0;
  delete m.dataset.detail;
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
    "<p>Vashi, Navi Mumbai</p><div class=info><p>1. Add groceries to your basket.<br><br>2. Log in with demo OTP 1234 and choose a free pickup slot. We’ll pack your groceries before you arrive.<br><br>3. Choose a demo payment or pay at pickup. Show your pickup code at the counter.</p></div><small>Interactive demo only. No real orders are sent.</small>" +
      shopBtn,
  );
}
// Demo-only gate. Never transmit or persist the phone number or OTP.
let signedIn = false;
try {
  signedIn = sessionStorage.getItem("mart.demoLogin") === "yes";
} catch {}
function setSession(active) {
  signedIn = active;
  try {
    if (active) sessionStorage.setItem("mart.demoLogin", "yes");
    else sessionStorage.removeItem("mart.demoLogin");
  } catch {}
}
function signOut() {
  setSession(false);
  basket();
}
function login() {
  show(
    "Log in to checkout",
    `
    <p class="demo-note">Demo login · Use a sample mobile number. No SMS will be sent.</p>
    <form class="auth" id="phoneForm" autocomplete="off" novalidate>
      <label for="mobile">Mobile number</label>
      <div class="phone"><b>+91</b><input type="tel" inputmode="numeric" id="mobile" placeholder="98765 43210" aria-describedby="authError" maxlength="18"></div>
      <p id="authError" role="alert"></p>
      <button class="pill">Get demo OTP ${icon("arrow")}</button>
      <button type="button" class="link" onclick="basket()">Back to basket</button>
    </form>`,
  );
  $("mobile").focus();
  $("phoneForm").onsubmit = (e) => {
    e.preventDefault();
    const phone = $("mobile").value.replace(/[\s-]/g, "").replace(/^\+91/, "");
    if (!/^[6-9]\d{9}$/.test(phone)) {
      $("authError").textContent =
        "Enter a 10-digit mobile number starting with 6, 7, 8 or 9.";
      $("mobile").focus();
      return;
    }
    verifyCode(phone.slice(-4));
  };
}
function verifyCode(lastFour) {
  show(
    "Enter OTP",
    `
    <p>+91 ••••••${lastFour} &nbsp; <button class="link" onclick="login()">Change number</button></p>
    <div class="info row between"><b>Demo OTP</b><strong>1234</strong></div>
    <form class="auth" id="otpForm" autocomplete="off">
      <label for="otp">Enter the 4-digit code</label>
      <input id="otp" type="text" inputmode="numeric" maxlength="4" placeholder="••••" aria-describedby="authError">
      <p id="authError" role="alert"></p>
      <button class="pill">Verify &amp; continue ${icon("arrow")}</button>
      <button type="button" class="link" onclick="basket()">Back to basket</button>
    </form>`,
  );
  $("otp").focus();
  $("otpForm").onsubmit = (e) => {
    e.preventDefault();
    if ($("otp").value !== "1234") {
      $("authError").textContent = "Incorrect OTP. Use 1234 for this demo.";
      $("otp").select();
      return;
    }
    setSession(true);
    pickup();
  };
}

function basket() {
  const savings = P.reduce(
    (a, p, i) => a + (p[3] ? p[3] - p[2] : 0) * (cart[i] || 0),
    0,
  );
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
      (savings
        ? "<div class=info>You saved ₹" + savings + " on this basket.</div>"
        : "") +
      '<div class="row between"><b>Store pickup</b><b>Free</b></div><div class="row between"><b>Order total</b><strong>₹' +
      sum +
      '</strong></div><button class=pill onclick="pickup()">Checkout ' +
      icon("arrow") +
      "</button>" +
      (signedIn
        ? '<button class="link logout" onclick="signOut()">Log out of demo</button>'
        : ""),
  );
}
let pickups = [];
try {
  const data = JSON.parse(localStorage.getItem("mart.pickups"));
  if (Array.isArray(data))
    pickups = data.filter(
      (o) =>
        o &&
        Number.isSafeInteger(o.code) &&
        Number.isSafeInteger(o.time) &&
        o.time > 0 &&
        o.time < 9e12 &&
        Array.isArray(o.items) &&
        o.items.every((i) => Number.isInteger(i) && i >= 0 && i <= 99) &&
        o.items.length === P.length,
    );
} catch {}
function persist() {
  try {
    localStorage.setItem("mart.pickups", JSON.stringify(pickups));
  } catch {}
}
function formatTime(t) {
  return new Date(t).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}
function pickup(edit = -1) {
  if (!signedIn && edit < 0) return login();
  const now = Date.now(),
    interval = 1800000;
  let opts = "";
  for (
    let t = Math.ceil((now + interval) / interval) * interval;
    t < now + 172800000;
    t += interval
  ) {
    const hour = new Date(t + 19800000).getUTCHours();
    if (hour >= 9 && hour < 21)
      opts += '<option value="' + t + '">' + formatTime(t) + "</option>";
  }
  show(
    edit < 0 ? "Choose pickup time" : "Change pickup time",
    "<p>MR MART · Vashi, Navi Mumbai</p><div class=info><label>Pickup slots (IST)<select id=slots>" +
      opts +
      "</select></label><b>" +
      (edit < 0
        ? n + (n === 1 ? " item" : " items") + " · ₹" + sum + " total"
        : "Pickup MR–" + pickups[edit].code) +
      '</b></div><small>Demo checkout. No payment or actual reservation.</small><button class=pill onclick="finish(' +
      edit +
      ')">' +
      (edit < 0 ? "Continue to payment" : "Save new time") +
      '</button><button class=link style="margin-top:16px" onclick="' +
      (edit < 0 ? "basket()" : "orders()") +
      '">Back</button>',
  );
}
function finish(edit) {
  if (!signedIn && edit < 0) return login();
  const time = Number($("slots").value);
  if (time < Date.now() + 1799000) {
    pickup(edit);
    m.querySelector(".info").prepend("Slot expired. Choose another time. ");
    return;
  }
  if (edit >= 0) {
    pickups[edit].time = time;
    persist();
    orders();
    return;
  }
  if (!n) return basket();
  payment(time);
}
function payment(time) {
  if (!signedIn) return login();
  show(
    "Payment",
    `
  <div class="info"><div class="row between"><b>MR MART · Vashi</b><strong>₹${sum}</strong></div>Pickup · ${formatTime(time)} IST</div>
  <p class="demo-note">Simulation only. No money moves and no payment details are needed.</p>
  <form id="gateway">
    <fieldset><legend>Choose a payment method</legend>
    <label><input type="radio" name="method" value="upi" checked><span>UPI<small>Demo account · shopper@demo</small></span></label>
    <label><input type="radio" name="method" value="card"><span>Debit or credit card<small>Test card · •••• 4242</small></span></label>
    <label><input type="radio" name="method" value="store"><span>Pay at pickup<small>At the Vashi counter</small></span></label>
    </fieldset>
    <p id="declined" role="alert"></p>
    <button class="pill" id="confirmPay">Simulate payment · ₹${sum}</button>
    <div class="row between"><button type="button" class="link" id="previous">Back</button><button type="button" class="link" id="fail">Simulate decline</button></div>
  </form>`,
  );
  const form = $("gateway"),
    btn = $("confirmPay"),
    fail = $("fail"),
    error = $("declined");
  $("previous").onclick = () => {
    pickup();
    if ([...$("slots").options].some((o) => +o.value === time))
      $("slots").value = time;
  };
  form.onchange = () => {
    error.textContent = "";
    fail.hidden = form.elements.method.value === "store";
    btn.textContent = fail.hidden
      ? "Confirm demo pickup"
      : "Simulate payment · ₹" + sum;
  };
  function processPayment(decline) {
    const method = form.elements.method.value;
    if (btn.disabled) return;
    if (time < Date.now() + 1799000) {
      pickup();
      m.querySelector(".info").prepend("Slot expired. Choose another time. ");
      return;
    }
    if (method === "store") return confirmOrder(time, method);
    btn.textContent = "Processing demo payment…";
    for (const el of form.elements) el.disabled = true;
    error.textContent = "";
    const timer = setTimeout(() => {
      m.removeEventListener("close", abort);
      if (!m.open || !form.isConnected) return;
      if (!decline) return confirmOrder(time, method);
      for (const el of form.elements) el.disabled = false;
      btn.textContent = "Retry payment · ₹" + sum;
      error.textContent =
        "Demo payment declined. Your basket is saved. Retry or change method.";
      btn.focus();
    }, 700);
    function abort() {
      clearTimeout(timer);
    }
    m.addEventListener("close", abort, { once: true });
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    processPayment(false);
  };
  fail.onclick = () => processPayment(true);
}
function receipt(method, code, cancelled = false) {
  if (!["upi", "card"].includes(method))
    return cancelled ? "No payment due" : "Pay at pickup";
  return (
    (cancelled ? "Demo refund" : "Demo paid") +
    " · " +
    (method === "upi" ? "UPI" : "Card •••• 4242") +
    "<br><small>Reference DEMO-" +
    code +
    "</small>"
  );
}
function confirmOrder(time, method) {
  if (!signedIn) return login();
  if (!n) return basket();
  const code = Math.floor(100000 + Math.random() * 900000);
  pickups.unshift({ code, time, method, items: P.map((_, i) => cart[i] || 0) });
  pickups.length = Math.min(30, pickups.length);
  persist();
  show(
    "Demo pickup confirmed",
    "<p>MR MART · Vashi</p><div class=info><small>Pickup code</small><h2>MR–" +
      code +
      "</h2><p>" +
      formatTime(time) +
      " IST<br>" +
      n +
      (n === 1 ? " item" : " items") +
      " · ₹" +
      sum +
      "<br>" +
      receipt(method, code) +
      '</p></div><p>This is a sample confirmation. No order was placed.</p><button class=pill onclick="orders()">My pickups</button><button class=pill onclick="modal.close()">Done</button>',
  );
  cart = {};
  render();
}
function orders() {
  show(
    "My pickups",
    pickups.length
      ? "<small>Last 30 demo orders on this device</small>" +
          pickups
            .map(({ items, time, code, cancelled, method }, i) => {
              const past = time < Date.now();
              return (
                "<div class=info><b>MR–" +
                code +
                " · " +
                (cancelled ? "Cancelled" : past ? "Past slot" : "Scheduled") +
                "</b><p>" +
                formatTime(time) +
                " IST</p><p>" +
                receipt(method, code, cancelled) +
                "</p><details><summary>View items · ₹" +
                items.reduce((s, v, j) => s + v * P[j][2], 0) +
                "</summary>" +
                items
                  .map((v, j) =>
                    v
                      ? "<p>" +
                        v +
                        " × " +
                        P[j][0] +
                        " · ₹" +
                        v * P[j][2] +
                        "</p>"
                      : "",
                  )
                  .join("") +
                '</details><button class=pill onclick="again(' +
                i +
                ')">Add to basket again</button>' +
                (!past && !cancelled
                  ? '<div class="row between" style="margin:18px 0 0"><button onclick="pickup(' +
                    i +
                    ')">Reschedule</button><button onclick="cancelPickup(' +
                    i +
                    ')">Cancel pickup</button></div>'
                  : "") +
                "</div>"
              );
            })
            .join("")
      : "<p>No demo orders on this device yet.</p>" + shopBtn,
  );
}
function again(i) {
  pickups[i].items.forEach(
    (v, j) => (cart[j] = Math.min(99, (cart[j] || 0) + v)),
  );
  render();
  basket();
}
function cancelPickup(i) {
  show(
    "Cancel MR–" + pickups[i].code + "?",
    '<p>This will mark the demo pickup as cancelled.</p><button class=pill onclick="pickups[' +
      i +
      '].cancelled=true;persist();orders()">Confirm cancellation</button><button class=pill onclick="orders()">Keep pickup</button>',
  );
}

render();
function home() {
  q.value = "";
  cat = "All";
  $("sort").value = "";
  render();
  window.scrollTo(0, 0);
}
function detail(i) {
  const [name, unit, price, old, c] = P[i];
  show(
    name,
    "<div class=big>" +
      pic(i) +
      "<small>" +
      C[c] +
      " · " +
      unit +
      "</small><p>" +
      notes[i] +
      '</p><div class="row between"><strong>₹' +
      price +
      (old ? " <s>₹" + old + "</s>" : "") +
      "</strong>" +
      step(i) +
      '</div></div><button class=pill onclick="basket()">View basket · ₹' +
      sum +
      "</button>",
  );
  m.dataset.detail = i + 1;
}
const kits = [
  [
    "Mango lassi",
    [14, 17],
    "Blend mango flesh with chilled curd and a splash of water. Serve over ice.",
  ],
  [
    "Vegetable pulao",
    [6, 10, 23],
    "Sauté diced carrots and peas in oil with cumin. Add rinsed rice and cook with water until fluffy.",
  ],
  [
    "Paneer sandwich",
    [3, 16, 0],
    "Layer sliced paneer and tomato between two slices of bread. Season and toast until golden.",
  ],
];
$("kits").innerHTML = kits
  .map(
    ([name, ids, copy], i) =>
      "<div class=kit><div class=row>" +
      ids.map(pic).join("") +
      "</div><h3>" +
      name +
      "</h3><p>" +
      copy +
      '</p><button class=pill onclick="bundle(' +
      i +
      ')">Add ingredients · ₹' +
      ids.reduce((a, id) => a + P[id][2], 0) +
      "</button></div>",
  )
  .join("");
function bundle(i) {
  for (const id of kits[i][1]) cart[id] = Math.min(99, (cart[id] || 0) + 1);
  render();
  basket();
}
function help() {
  show(
    "Shopping help",
    [
      [
        "Is this the official store?",
        "This is an independent design demo for MR MART Vashi. Products, times and prices are examples. No orders are sent.",
      ],
      [
        "How do I collect my groceries?",
        "In this concept, select a slot and show your confirmation code at the Vashi pickup counter. Try a simulated UPI or card payment, or select pay at pickup.",
      ],
      [
        "Which times can I select?",
        "The demo offers half-hour slots from 9 am to 8:30 pm IST over the next 48 hours, with at least 30 minutes for packing.",
      ],
      [
        "What comes with a recipe?",
        "Each recipe adds one pack of each pictured grocery. Pantry basics such as salt, spices and oil are excluded.",
      ],
      [
        "Where is my basket saved?",
        "This browser stores your shopping activity on this device when local storage is available.",
      ],
    ]
      .map(
        ([a, b]) =>
          "<details><summary>" + a + "</summary><p>" + b + "</p></details>",
      )
      .join(""),
  );
}
function privacy() {
  show(
    "Privacy & storage",
    "<p>This demo stores basket contents, favourites and pickup history in this browser. Your number and OTP stay on this page and are never saved or sent. Login lasts for this tab. Pickup history is shared on this device. Clearing site data removes your saved activity.</p>",
  );
}
