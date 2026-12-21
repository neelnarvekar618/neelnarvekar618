const icons = {
  cart: "M2 3h3l3 13h12l2-10H6M11 20a1 1 0 11-2 0 1 1 0 112 0M20 20a1 1 0 11-2 0 1 1 0 112 0",
  home: "M3 10L12 2l9 8v11H3ZM9 21V13h6v8",
  user: "M16 7a4 4 0 11-8 0 4 4 0 118 0M4 21v-2a8 6 0 0116 0v2",
  grid: "M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z",
  bot: "M4 8h16v12H4ZM12 8V4H9M9 13v2m6-2v2M2 12v4m20-4v4",
  clock: "M22 12a10 10 0 11-20 0 10 10 0 1120 0M12 6v6l4 2",
  leaf: "M4 20L15 9M6 18C1 5 14 6 20 3Q22 24 6 18",
  shield: "M12 2L3 6v6Q4 19 12 22Q20 19 21 12V6ZM8 12l3 3 5-6",
  undo: "M3 4v6h6M3 10a9 9 0 11 2 9",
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
  C = [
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
  ],
  P = [];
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
const route = location.pathname,
  productId = route.startsWith("/product/")
    ? Number(route.split("/")[2])
    : null;
const params = new URLSearchParams(location.search);
let page = Math.max(1, parseInt(params.get("page")) || 1);
q.value = params.get("q") || "";
$("sort").value = params.get("sort") || "";
document.querySelectorAll("nav a").forEach((a) => {
  if (a.pathname === route) a.setAttribute("aria-current", "page");
});
let cart = {},
  saved = [],
  cat = q.value
    ? "All"
    : route === "/offers"
      ? "Deals"
      : route === "/saved"
        ? "Saved"
        : route.startsWith("/category/")
          ? C[Number(route.split("/")[2])]
          : "All",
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
  if (i >= 24) return pack(P[i][0], P[i][4], i, "pic");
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
  if (!stock[i] && !cart[i]) return "<small>Sold out</small>";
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
    : '<button class=add onclick="change(' + i + ',1)">ADD</button>';
}
function render() {
  if (!P.length) return;
  for (let i in cart)
    if (!P[i] || !Number.isInteger(cart[i]) || cart[i] < 0 || cart[i] > 99)
      delete cart[i];
  n = sum = 0;
  P.forEach((p, i) => {
    n += cart[i] || 0;
    sum += p[2] * (cart[i] || 0);
  });
  if (n && deliver) sum += shop.fee;
  $("count").textContent = n;
  $("count").hidden = !n;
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
  $("mobileCount").textContent = n ? "(" + n + ")" : "";
  departments();
  weekly();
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
  const size = route === "/" && !q.value ? 12 : 24;
  ids = ids.filter((i) => {
    if (route === "/shop" && groups[group] && !q.value && !belongs(i, group))
      return false;
    const [name, , , old, c] = P[i];
    return (
      (cat === "All" ||
        (cat === "Deals" && old) ||
        cat === C[c] ||
        (cat === "Saved" && saved.includes(i))) &&
      (name + " " + C[c]).toLowerCase().includes(q.value.trim().toLowerCase())
    );
  });
  const pages = Math.ceil(ids.length / size);
  page = Math.min(page, pages || 1);
  const href = (n) => {
    const u = new URL(location.href);
    u.search = "";
    if (groups[group]) u.searchParams.set("group", group);
    u.searchParams.set("page", n);
    if (q.value) u.searchParams.set("q", q.value);
    if ($("sort").value) u.searchParams.set("sort", $("sort").value);
    return u.pathname + u.search;
  };
  const featured = route === "/" && !q.value;
  $("pages").replaceChildren();
  if (featured)
    $("pages").innerHTML =
      '<a class=pill href="/shop">Shop all ' + P.length + " products →</a>";
  else if (pages > 1)
    for (const n of [...new Set([1, page - 1, page, page + 1, pages])].filter(
      (n) => n > 0 && n <= pages,
    )) {
      const a = document.createElement("a");
      a.href = href(n) + "#shop";
      a.textContent = n;
      if (page === n) a.setAttribute("aria-current", "page");
      $("pages").append(a);
    }
  if (route !== "/" && !q.value)
    $("title").textContent =
      productId !== null
        ? "More products"
        : cat === "All"
          ? "All products"
          : cat;
  if (productId !== null) {
    const [name, unit, price, old, c] = P[productId];
    $("feature").innerHTML =
      `<div>${pic(productId)}</div><div><a href="/category/${c}">${C[c]}</a><p>${unit} · ${stock[productId]} available at ${shop.name}</p><strong>₹${price}</strong> ${old ? "<s>₹" + old + "</s>" : ""}<p>${notes[productId] || "Check the product label for specifications and care instructions."}</p>${step(productId)} <button class=pill onclick="basket()">View basket · ₹${sum}</button></div>`;
  }
  $("grid").innerHTML =
    ids
      .slice((page - 1) * size, page * size)
      .map((i) => {
        const [name, unit, price, old, c] = P[i];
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
          '<a class=detail href="/product/' +
          i +
          '">' +
          pic(i) +
          "<h3>" +
          name +
          "</h3></a><small>" +
          unit +
          '</small><div class="row between"><strong>₹' +
          price +
          (old ? " <s>₹" + old + "</s>" : "") +
          "</strong>" +
          step(i) +
          '</div><button class=buy onclick="buy(' +
          i +
          ')">Buy now</button></article>'
        );
      })
      .join("") ||
    "<div class=empty>" +
      (cat === "Saved"
        ? "Tap a heart to save a grocery item."
        : "No products matched your search.") +
      "<button class=pill onclick=\"filter('All')\">Browse all</button></div>";
  if (route === "/" && !q.value) {
    $("title").textContent = "Market picks";
    shelves();
  }
  $("matches").textContent =
    (featured ? "12 of " : "") + ids.length + " products";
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
  if (d > 0 && stock[i] <= (cart[i] || 0))
    return show("Stock limit", "<p>No more available.</p>");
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
  if (c === "All") return location.assign("/shop");
  if (c === "Saved") return location.assign("/saved");
  if (C.includes(c)) return location.assign("/category/" + C.indexOf(c));

  q.value = "";
  cat = c;
  render();
  jump();
}
q.oninput = () => {
  page = 1;
  cat = "All";
  render();
  window.scrollTo(0, 0);
};
q.onkeydown = (e) => {
  if (e.key === "Enter") {
    return location.assign("/shop?q=" + encodeURIComponent(q.value));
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
let shops = [],
  shop,
  deliver = false,
  address = "",
  gatewayEnabled = false;
function how() {
  if (!shop) return;
  show(
    "Choose your store",
    `<p>${demo ? "Sample locations · " : ""}Pickup is free. Delivery is available within each store’s PIN code.</p>
 <label>Find by PIN code<input id="areaPin" maxlength="6" inputmode="numeric" placeholder="Enter 6 digits"></label>
 <button class="link" id="nearby">Use my location</button><small id="nearNote" role="status"></small>
 <div id="storeList"></div>`,
  );
  let ordered = shops.slice();
  function list() {
    if (!$("storeList")) return;
    $("storeList").innerHTML =
      ordered
        .filter((x) => x.pin.startsWith($("areaPin").value.trim()))
        .map(
          (
            x,
          ) => `<div class="info storeCard"><b>${x.name}${x.id === shop.id ? " · Current" : ""}</b>
 <small>${x.address} · ${x.pin}${x.km !== undefined ? " · " + x.km.toFixed(1) + " km" : ""}</small>
 <div><button onclick="chooseStore('${x.id}',false)">Pickup</button><button onclick="chooseStore('${x.id}',true)">Delivery · ₹${x.fee}</button></div></div>`,
        )
        .join("") ||
      "<p>No matching store. Clear the PIN to see all pickup locations.</p>";
  }
  $("areaPin").oninput = list;
  $("nearby").onclick = () => {
    const note = $("nearNote"),
      fail = () =>
        (note.textContent = "Location unavailable. Enter a PIN instead.");
    if (!navigator.geolocation) return fail();
    note.textContent = "Finding closest stores…";
    navigator.geolocation.getCurrentPosition(
      ({ coords: c }) => {
        const rad = Math.PI / 180;
        ordered = shops
          .map((x) => ({
            ...x,
            km:
              12742 *
              Math.asin(
                Math.sqrt(
                  Math.sin(((x.lat - c.latitude) * rad) / 2) ** 2 +
                    Math.cos(c.latitude * rad) *
                      Math.cos(x.lat * rad) *
                      Math.sin(((x.lng - c.longitude) * rad) / 2) ** 2,
                ),
              ),
          }))
          .sort((a, b) => a.km - b.km);
        note.textContent = "Nearest first · straight-line distance";
        list();
      },
      fail,
      { timeout: 8000 },
    );
  };
  list();
}
async function chooseStore(id, delivery) {
  try {
    const old = sum;
    show("Updating basket", "<p>Checking stock and prices…</p>");
    await refresh(id, delivery);
    address = "";
    const changed = [];
    for (const i in cart)
      if (cart[i] > stock[i]) {
        changed.push(P[i][0]);
        cart[i] = stock[i];
      }
    render();
    if (changed.length || (old !== sum && n))
      show(
        "Review your basket",
        `<p>${changed.length ? "Quantity updated for " + changed.join(", ") + "." : ""} New total ₹${sum} including fees.</p><button class=pill onclick="basket()">View basket</button>`,
      );
    else if (n) basket();
    else m.close();
  } catch (e) {
    problem(e);
  }
}
async function payNow(code) {
  try {
    show("Razorpay test checkout", "<p>Preparing your payment…</p>");
    const config = await api("payments/start", { code });
    if (!window.Razorpay)
      await new Promise((ok, fail) => {
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = ok;
        script.onerror = () => fail(Error("Checkout unavailable"));
        document.head.append(script);
      });
    m.close();
    new window.Razorpay({
      ...config,
      name: "MR MART · Test",
      handler: async (response) => {
        try {
          await api("payments/verify", response);
          await orders();
        } catch (e) {
          problem(e);
        }
      },
      modal: { ondismiss: () => orders() },
    }).open();
  } catch (e) {
    show(
      "Payment pending",
      '<p>Check order history before retrying. Unpaid holds expire after 15 minutes.</p><button class=pill onclick="orders()">My orders</button>',
    );
  }
}
let signedIn = false,
  demo = false,
  challenge,
  stock = [],
  checkoutId,
  afterLogin;
async function api(path, body) {
  const r = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  const data = await r.json();
  if (!r.ok) {
    if (r.status === 401) signedIn = false;
    throw Error(data.error);
  }
  return data;
}
function problem(e) {
  show(
    "Please try again",
    '<p id="problem"></p><button class=pill onclick="location.reload()">Refresh store</button>',
  );
  $("problem").textContent = e.message;
}
async function refresh(id = shop?.id || "vashi", mode = deliver) {
  const data = await api("store?branch=" + encodeURIComponent(id));
  shops = data.branches;
  shop = shops.find((x) => x.id === data.branch);
  try {
    localStorage.mrStore = JSON.stringify([shop.id, mode]);
  } catch {}
  deliver = mode;
  gatewayEnabled = data.gateway;
  document.querySelector(".place div").innerHTML =
    (deliver ? "Delivery" : "Pickup") +
    " · " +
    shop.name +
    "<small>" +
    shop.pin +
    " · Change store</small>";
  demo = data.demo;
  signedIn = data.logged;
  stock = data.products.map((p) => p.stock);
  data.products.forEach(({ id, name, unit, price, listPrice, category }) => {
    P[id] = [name, unit, price, listPrice > price ? listPrice : 0, category];
  });
  if (!demo) {
    document.querySelector(".bar").textContent = "MR MART · Pickup & delivery";
    document.querySelector("footer span").textContent = "MR MART · Navi Mumbai";
    document.querySelector(".band p").textContent =
      "Find a nearby store and reserve your slot.";
  }
  $("account").textContent = signedIn ? "Log out" : "Log in";
  render();
  if ($("kits")) recipes();
}
async function signOut() {
  try {
    await api("logout", {});
    signedIn = false;
    pickups = [];
    checkoutId = null;
    $("account").textContent = "Log in";
    m.close();
    if (n) basket();
  } catch (e) {
    problem(e);
  }
}
function login(next = pickup) {
  afterLogin = next;
  show(
    "Log in to checkout",
    `
    <p class="demo-note">${demo ? "Demo login · Use a sample number. No SMS will be sent." : "We will send a verification code by SMS."}</p>
    <form class="auth" id="phoneForm" autocomplete="off" novalidate>
      <label for="mobile">Mobile number</label>
      <div class="phone"><b>+91</b><input type="tel" inputmode="numeric" id="mobile" placeholder="98765 43210" aria-describedby="authError" maxlength="18"></div>
      <p id="authError" role="alert"></p>
      <button class="pill">Get OTP ${icon("arrow")}</button>
      <button type="button" class="link" onclick="basket()">Back to basket</button>
    </form>`,
  );
  $("mobile").focus();
  $("phoneForm").onsubmit = async (e) => {
    e.preventDefault();
    const phone = $("mobile").value.replace(/[\s-]/g, "").replace(/^\+91/, "");
    if (!/^[6-9]\d{9}$/.test(phone)) {
      $("authError").textContent =
        "Enter a 10-digit mobile number starting with 6, 7, 8 or 9.";
      $("mobile").focus();
      return;
    }
    const form = e.currentTarget;
    const btn = form.querySelector(".pill");
    btn.disabled = true;
    try {
      const result = await api("otp", { phone });
      if (m.open && form.isConnected) {
        challenge = result.id;
        verifyCode(phone.slice(-4));
      }
    } catch (err) {
      form.querySelector("#authError").textContent = err.message;
    } finally {
      btn.disabled = false;
    }
  };
}
function verifyCode(lastFour) {
  show(
    "Enter OTP",
    `
    <p>+91 ••••••${lastFour} &nbsp; <button class="link" onclick="login(afterLogin)">Change number</button></p>
    ${demo ? '<div class="info row between"><b>Demo OTP</b><strong>1234</strong></div>' : "<p>Check your SMS for the code.</p>"}
    <form class="auth" id="otpForm" autocomplete="off">
      <label for="otp">Enter your code</label>
      <input id="otp" type="text" inputmode="numeric" maxlength="10" placeholder="••••" aria-describedby="authError">
      <p id="authError" role="alert"></p>
      <button class="pill">Verify &amp; continue ${icon("arrow")}</button>
      <button type="button" class="link" onclick="basket()">Back to basket</button>
    </form>`,
  );
  $("otp").focus();
  $("otpForm").onsubmit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const btn = form.querySelector(".pill");
    btn.disabled = true;
    try {
      await api("login", { id: challenge, code: $("otp").value });
      signedIn = true;
      $("account").textContent = "Log out";
      if (m.open && form.isConnected) afterLogin();
    } catch (err) {
      form.querySelector("#authError").textContent = err.message;
      form.querySelector("#otp").select();
    } finally {
      btn.disabled = false;
    }
  };
}
function basket() {
  if (!P.length) return;
  const savings = P.reduce(
    (a, p, i) => a + (p[3] ? p[3] - p[2] : 0) * (cart[i] || 0),
    0,
  );
  if (!n) return show("Your basket", "<p>Your basket is empty.</p>" + shopBtn);
  show(
    "Your basket",
    budgetLine() +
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
      `<div class="row between"><button class="switch" onclick="how()">${shop.name} · ${deliver ? "Delivery" : "Pickup"} · Change</button><b>${deliver ? "₹" + shop.fee : "Free"}</b></div><div class="row between"><b>Order total</b><strong>₹` +
      sum +
      '</strong></div><button class=pill onclick="pickup()">Checkout ' +
      icon("arrow") +
      "</button>" +
      (signedIn
        ? '<button class="link logout" onclick="signOut()">Log out</button>'
        : ""),
  );
}
let pickups = [];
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
    edit < 0
      ? deliver
        ? "Delivery details"
        : "Choose pickup time"
      : "Change time",
    `<p>MR MART · ${edit < 0 ? shop.name : pickups[edit].location}</p><div class=info>${deliver && edit < 0 ? `<label>${demo ? "Use a sample address" : "Delivery address"} · ${shop.pin}<input id="address" maxlength="200" required minlength="8" placeholder="Flat, building and street"></label>` : ""}<label>Time slots (IST)<select id=slots>` +
      opts +
      "</select></label><b>" +
      (edit < 0
        ? n + (n === 1 ? " item" : " items") + " · ₹" + sum + " total"
        : "Order MR–" + pickups[edit].code) +
      "</b></div><small>" +
      (demo ? "Demo checkout · No real reservation." : "Pay at handover.") +
      '</small><button class=pill onclick="finish(' +
      edit +
      ')">' +
      (edit < 0 ? "Continue to payment" : "Save new time") +
      '</button><button class=link style="margin-top:16px" onclick="' +
      (edit < 0 ? "basket()" : "orders()") +
      '">Back</button>',
  );
}
async function finish(edit) {
  if ($("address")) {
    address = $("address").value.trim();
    $("address").setCustomValidity("");
    if (address.length < 8) {
      $("address").setCustomValidity("Enter flat, building and street.");
      $("address").reportValidity();
      return;
    }
  }
  if (!signedIn && edit < 0) return login();
  const time = Number($("slots").value);
  if (time < Date.now() + 1799000) {
    pickup(edit);
    m.querySelector(".info").prepend("Slot expired. Choose another time. ");
    return;
  }
  if (edit >= 0) {
    try {
      await api("orders/change", {
        code: pickups[edit].code,
        status: "Reschedule",
        time,
      });
    } catch (err) {
      return problem(err);
    }
    orders();
    return;
  }
  if (!n) return basket();
  payment(time);
}
function payment(time) {
  if (!signedIn) return login();
  checkoutId = crypto.randomUUID();
  if (gatewayEnabled)
    return show(
      "Payment",
      `<p>${shop.name} · ${formatTime(time)} · ₹${sum}</p><p>Test mode. No real money moves.</p><button id=confirmPay class=pill onclick="confirmOrder(${time},'razorpay')">Razorpay test · ₹${sum}</button><button class=link onclick="confirmOrder(${time},'store')">Pay at handover</button>`,
    );
  if (!demo)
    return show(
      "Review order",
      `<div class=info>MR MART · ${shop.name}<br>${formatTime(time)} IST<br><strong>₹${sum} at handover</strong></div><button class=pill id=confirmPay onclick="confirmOrder(${time},'store')">Place order · ₹${sum}</button><button class=link onclick="pickup()">Back</button>`,
    );
  if (!signedIn) return login();
  show(
    "Payment",
    `
  <div class="info"><div class="row between"><b>MR MART · ${shop.name}</b><strong>₹${sum}</strong></div>${deliver ? "Delivery" : "Pickup"} · ${formatTime(time)} IST</div>
  <p class="demo-note">Simulation only. No money moves and no payment details are needed.</p>
  <form id="gateway">
    <fieldset><legend>Choose a payment method</legend>
    <label><input type="radio" name="method" value="upi" checked><span>UPI<small>Demo account · shopper@demo</small></span></label>
    <label><input type="radio" name="method" value="card"><span>Debit or credit card<small>Test card · •••• 4242</small></span></label>
    <label><input type="radio" name="method" value="store"><span>Pay at handover<small>Cash upon collection or delivery</small></span></label>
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
      ? "Confirm demo order"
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
  form.onsubmit = async (e) => {
    e.preventDefault();
    processPayment(false);
  };
  fail.onclick = () => processPayment(true);
}
function receipt(method, code, cancelled = false, delivery = false) {
  if (!["upi", "card"].includes(method))
    return cancelled
      ? "No payment due"
      : delivery
        ? "Pay on delivery"
        : "Pay at pickup";
  return (
    (cancelled ? "Demo refund" : "Demo paid") +
    " · " +
    (method === "upi" ? "UPI" : "Card •••• 4242") +
    "<br><small>Reference DEMO-" +
    code +
    "</small>"
  );
}
async function confirmOrder(time, method) {
  if (!signedIn) return login();
  if (!n) return basket();
  const btn = $("confirmPay");
  if (!btn || btn.dataset.sending) return;
  btn.dataset.sending = "yes";
  btn.disabled = true;
  btn.textContent = "Placing order…";
  try {
    const order = await api("orders", {
      request: checkoutId,
      branch: shop.id,
      delivery: deliver ? address : "",
      pin: shop.pin,
      method,
      time,
      amount: sum,
      items: P.map((_, i) => cart[i] || 0),
    });
    cart = {};
    render();
    if (order.payment === "pending") return payNow(order.code);
    if (order.method === "razorpay") return orders();
    show(
      deliver
        ? "Delivery confirmed"
        : demo
          ? "Demo pickup confirmed"
          : "Pickup confirmed",
      `<p>MR MART · ${shop.name}</p><div class=info><small>Order code</small><h2>MR–${order.code}</h2><p>${formatTime(order.time)} IST<br>₹${order.amount}<br>${receipt(order.method, order.code, false, order.delivery)}</p></div><button class=pill onclick="orders()">My orders</button><button class=pill onclick="modal.close()">Done</button>`,
    );
    refresh().catch(() => {});
  } catch (e) {
    if (!signedIn) return login();
    delete btn.dataset.sending;
    btn.disabled = false;
    btn.textContent = "Retry order";
    const error = $("declined") || document.createElement("p");
    if (!error.isConnected) btn.before(error);
    error.textContent =
      e.message + " Check My orders before starting another order.";
  }
}
async function orders() {
  if (!signedIn) return login(orders);
  try {
    pickups = await api("orders");
  } catch (e) {
    return problem(e);
  }
  show(
    "My orders",
    pickups.length
      ? "<small>Most recent 30 orders</small>" +
          pickups
            .map(
              (
                {
                  items,
                  time,
                  code,
                  status,
                  method,
                  amount,
                  prices,
                  cancelled,
                  delivery,
                  location,
                  fee,
                  payment,
                },
                i,
              ) =>
                `<div class=info><b>MR–${code} · ${status}</b><p>${location} · ${delivery ? "Delivery · ₹" + fee : "Pickup"}</p>${payment === "pending" ? `<button class=pill onclick="payNow('${code}')">Retry payment</button><button onclick="cancelPickup(${i})">Cancel order</button>` : ""}<p>${formatTime(time)} IST</p><p>${method === "razorpay" ? "Test payment · " + payment : ["Collected", "Delivered"].includes(status) && method === "store" ? "Paid at handover" : receipt(method, code, cancelled, delivery)}</p><details><summary>View items · ₹${amount}</summary>${items.map((qty, j) => (qty ? `<p>${qty} × ${P[j][0]} · ₹${qty * prices[j]}</p>` : "")).join("")}</details><button class=pill onclick="again(${i})">Add to basket again</button>${status === "Scheduled" && time > Date.now() ? `<div class="row between" style="margin-top:16px"><button onclick="pickup(${i})">Reschedule</button><button onclick="cancelPickup(${i})">Cancel order</button></div>` : ""}</div>`,
            )
            .join("")
      : "<p>No orders yet.</p>" + shopBtn,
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
    "Cancel order?",
    `<p>Cancel MR–${pickups[i].code} and release the items?</p><button class=pill onclick="cancelNow(${i})">Confirm cancellation</button><button class=link onclick="orders()">Keep order</button>`,
  );
}
async function cancelNow(i) {
  try {
    await api("orders/change", { code: pickups[i].code, status: "Cancelled" });
    await refresh();
    orders();
  } catch (e) {
    problem(e);
  }
}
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
      (notes[i] || C[c]) +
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
function recipes() {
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
}
function bundle(i) {
  if (kits[i][1].some((id) => stock[id] <= (cart[id] || 0)))
    return show(
      "Check stock",
      "<p>One or more ingredients are unavailable in this quantity.</p>",
    );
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
        demo
          ? "Independent demo. No real orders are placed."
          : "Choose your branch for pickup or delivery.",
      ],
      [
        "How do I collect my groceries?",
        "Select a slot and show your confirmation code at handover. Review your selected payment method at checkout.",
      ],
      [
        "Which times can I select?",
        "We offer half-hour slots from 9 am to 8:30 pm IST over the next 48 hours, with at least 30 minutes for packing.",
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
    `<p>Your basket and favourites stay in this browser. Location sorting stays in your browser. Your delivery address is stored with the order for fulfillment. A session cookie links your orders to the server. ${demo ? "Use a sample number. No SMS is sent. Demo orders are accessible only during this session." : "Your number goes to our verification provider for SMS. We use a pseudonymous account identifier for your orders."} Log out on shared devices.</p>`,
  );
}
$("account").onclick = () => (signedIn ? signOut() : login(() => m.close()));
async function initialStore() {
  let saved;
  try {
    saved = JSON.parse(localStorage.mrStore);
  } catch {}
  if (Array.isArray(saved) && /^[a-z][a-z0-9-]{1,30}$/.test(saved[0])) {
    try {
      return await refresh(saved[0], saved[1] === true);
    } catch {}
  }
  await refresh("vashi", false);
}
