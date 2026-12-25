let products = [
  { id: 1, name: "প্রিমিয়াম মেনস ফরমাল শার্ট", category: "fashion", price: 1299, oldPrice: 1699, rating: 4.8, reviews: 124, tag: "-24%", image: "assets/fashion.svg" },
  { id: 2, name: "স্মার্ট ওয়াচ সিরিজ ৮", category: "electronics", price: 2499, oldPrice: 3299, rating: 4.9, reviews: 218, tag: "-20%", image: "assets/electronics.svg" },
  { id: 3, name: "আর্টিশ্যান সিরামিক ডেকোর", category: "home", price: 899, oldPrice: 1199, rating: 4.7, reviews: 86, tag: "-25%", image: "assets/home.svg" },
  { id: 4, name: "লাক্সারি পারফিউম কিট", category: "beauty", price: 1599, oldPrice: 2100, rating: 4.9, reviews: 173, tag: "-24%", image: "assets/beauty.svg" },
  { id: 5, name: "ক্যাজুয়াল উইকএন্ড স্নিকার", category: "fashion", price: 1899, oldPrice: 2499, rating: 4.6, reviews: 95, tag: "-20%", image: "assets/fashion.svg" },
  { id: 6, name: "ওয়্যারলেস নোয়েজ ক্যান্সেলিং হেডফোন", category: "electronics", price: 2199, oldPrice: 2899, rating: 4.8, reviews: 142, tag: "-25%", image: "assets/electronics.svg" },
  { id: 7, name: "মিনিমাল টেবিল ল্যাম্প", category: "home", price: 1399, oldPrice: 1799, rating: 4.5, reviews: 64, tag: "-22%", image: "assets/home.svg" },
  { id: 8, name: "অর্গানিক স্কিনকেয়ার সেট", category: "beauty", price: 1199, oldPrice: 1499, rating: 4.7, reviews: 108, tag: "-20%", image: "assets/beauty.svg" }
];

const categoryNames = { fashion: "ফ্যাশন", electronics: "ইলেকট্রনিক্স", home: "হোম & লাইভিং", beauty: "বিউটি" };
let activeFilter = "all";
let visibleCount = 8;
let cart = JSON.parse(localStorage.getItem("uks-cart") || "[]");
let orders = JSON.parse(localStorage.getItem("uks-orders") || "[]");

const grid = document.getElementById("productGrid");
const cartDrawer = document.getElementById("cartDrawer");
const overlay = document.getElementById("overlay");
const cartItems = document.getElementById("cartItems");
const checkoutModal = document.getElementById("checkoutModal");
const productModal = document.getElementById("productModal");

function formatBdt(value) {
  return new Intl.NumberFormat("bn-BD").format(value) + "৳";
}

function renderProducts() {
  const search = document.getElementById("searchInput").value.trim().toLowerCase();
  const filtered = products.filter(p => {
    const matchesFilter = activeFilter === "all" || p.category === activeFilter;
    const matchesSearch = !search || p.name.toLowerCase().includes(search) || categoryNames[p.category].includes(search);
    return matchesFilter && matchesSearch;
  }).slice(0, visibleCount);

  grid.innerHTML = filtered.map(p => `
    <article class="product-card">
      <div class="product-image">
        <span class="sale-tag">${p.tag}</span>
        <button class="wish-btn" aria-label="পছন্দের তালিকা" data-wish="${p.id}">♡</button>
        <img src="${p.image}" alt="${p.name}" loading="lazy" />
      </div>
      <div class="product-info">
        <span class="product-category">${categoryNames[p.category]}</span>
        <h3>${p.name}</h3>
        <div class="rating">★★★★★ <span>${p.rating} (${p.reviews})</span></div>
        <div class="price-row">
          <div><span class="price">${formatBdt(p.price)}</span><span class="old-price">${formatBdt(p.oldPrice)}</span></div>
          <button class="add-btn" data-add="${p.id}" aria-label="কার্টে যোগ করুন">+</button>
        </div>
      </div>
    </article>
  `).join("") || `<p style="grid-column:1/-1;text-align:center;color:#68726d;padding:40px">কোন পণ্য পাওয়া যায়নি।</p>`;
}

function saveCart() {
  localStorage.setItem("uks-cart", JSON.stringify(cart));
  updateCart();
}

function updateCart() {
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  document.getElementById("cartCount").textContent = count;
  document.getElementById("drawerCount").textContent = `(${count})`;
  document.getElementById("cartTotal").textContent = formatBdt(total);
  document.getElementById("checkoutTotal").textContent = formatBdt(total);

  if (!cart.length) {
    cartItems.innerHTML = `<div class="empty-cart"><div><span>♧</span><p>আপনার কার্ট খালি</p></div></div>`;
  } else {
    cartItems.innerHTML = cart.map(item => `
      <div class="cart-item">
        <img src="${item.image}" alt="${item.name}" />
        <div><h4>${item.name}</h4><strong>${formatBdt(item.price)}</strong>
          <div class="qty"><button data-dec="${item.id}">−</button><span>${item.qty}</span><button data-inc="${item.id}">+</button></div>
        </div>
        <button class="remove-item" data-remove="${item.id}" aria-label="সরিয়ে দিন">×</button>
      </div>
    `).join("");
  }
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2200);
}

function openCart() { cartDrawer.classList.add("open"); overlay.classList.add("show"); document.body.classList.add("locked"); }
function closeAll() { cartDrawer.classList.remove("open"); checkoutModal.classList.remove("open"); productModal.classList.remove("open"); overlay.classList.remove("show"); document.body.classList.remove("locked"); }

function openProductDetail(productId) {
  const p = products.find(item => item.id === productId);
  const gallery = [
    p.image,
    p.category === "fashion" ? "assets/fashion.svg" : p.category === "electronics" ? "assets/electronics.svg" : p.category === "home" ? "assets/home.svg" : "assets/beauty.svg",
    p.category === "fashion" ? "assets/hero.svg" : p.category === "electronics" ? "assets/electronics.svg" : p.category === "home" ? "assets/home.svg" : "assets/beauty.svg",
    p.category === "fashion" ? "assets/fashion.svg" : p.category === "electronics" ? "assets/electronics.svg" : p.category === "home" ? "assets/home.svg" : "assets/beauty.svg"
  ];
  document.getElementById("productDetail").innerHTML = `
    <div class="product-detail-grid">
      <div class="detail-gallery">
        <img class="detail-main-image" id="detailMainImage" src="${gallery[0]}" alt="${p.name}" />
        <div class="detail-thumbs">
          ${gallery.map((img, i) => `<button class="${i === 0 ? "active" : ""}" data-detail-image="${img}"><img src="${img}" alt="${p.name} ভিউ ${i + 1}" /></button>`).join("")}
        </div>
      </div>
      <div class="detail-info">
        <span class="detail-category">${categoryNames[p.category]}</span>
        <h2>${p.name}</h2>
        <div class="detail-rating">★★★★★ <span>${p.rating} (${p.reviews} রিভিউ)</span></div>
        <div class="detail-price"><strong>${formatBdt(p.price)}</strong><del>${formatBdt(p.oldPrice)}</del><span class="sale-tag">${p.tag}</span></div>
        <p class="detail-description">উৎকৃষ্ট মানের প্রিমিয়াম পণ্য। বাংলাদেশের সব জেলার জন্য দ্রুত ও নিরাপদ ডেলিভারি। পণ্যের রঙ বা মাপের প্রয়োজন থাকলে অর্ডারের সময় ঠিকানার সাথে লিখুন। ৭ দিনের মধ্যে সহজ রিটার্ন সুবিধা।</p>
        <div class="detail-actions">
          <button class="detail-cart" data-detail-cart="${p.id}">কার্টে যোগ করুন</button>
          <button class="detail-buy" data-detail-buy="${p.id}">কিনুন</button>
        </div>
        <div class="detail-comments">
          <h4>গ্রাহকের মন্তব্য</h4>
          <div class="comment"><b>রহিমা আক্তার:</b> পণ্যটি খুবই সুন্দর, ডেলিভারিও দ্রুত পেয়েছি।</div>
          <div class="comment"><b>সামিউল হাসান:</b> কোয়ালিটি ভালে—প্যাকেজিংও নিরাপদ ছিল।</div>
        </div>
      </div>
    </div>
  `;
  productModal.classList.add("open");
  overlay.classList.add("show");
  document.body.classList.add("locked");
}

grid.addEventListener("click", e => {
  const add = e.target.closest("[data-add]");
  const wish = e.target.closest("[data-wish]");
  const card = e.target.closest(".product-card");
  if (add) {
    const product = products.find(p => p.id === Number(add.dataset.add));
    const existing = cart.find(i => i.id === product.id);
    existing ? existing.qty++ : cart.push({ ...product, qty: 1 });
    saveCart();
    showToast("পণ্যটি কার্টে যোগ হয়েছে");
  }
  if (wish) {
    wish.classList.toggle("active");
    wish.textContent = wish.classList.contains("active") ? "♥" : "♡";
  }
  if (card && !add && !wish) {
    const addInside = card.querySelector("[data-add]");
    openProductDetail(Number(addInside.dataset.add));
  }
});

document.getElementById("productDetail").addEventListener("click", e => {
  const thumb = e.target.closest("[data-detail-image]");
  const detailCart = e.target.closest("[data-detail-cart]");
  const detailBuy = e.target.closest("[data-detail-buy]");
  if (thumb) {
    document.getElementById("detailMainImage").src = thumb.dataset.detailImage;
    document.querySelectorAll("[data-detail-image]").forEach(button => button.classList.remove("active"));
    thumb.classList.add("active");
  }
  if (detailCart) {
    const p = products.find(item => item.id === Number(detailCart.dataset.detailCart));
    const existing = cart.find(item => item.id === p.id);
    existing ? existing.qty++ : cart.push({ ...p, qty: 1 });
    saveCart();
    showToast("পণ্যটি কার্টে যোগ হয়েছে");
  }
  if (detailBuy) {
    const p = products.find(item => item.id === Number(detailBuy.dataset.detailBuy));
    cart = [{ ...p, qty: 1 }];
    saveCart();
    productModal.classList.remove("open");
    checkoutModal.classList.add("open");
  }
});

document.getElementById("filterTabs").addEventListener("click", e => {
  if (!e.target.dataset.filter) return;
  activeFilter = e.target.dataset.filter;
  document.querySelectorAll("#filterTabs button").forEach(b => b.classList.toggle("active", b === e.target));
  visibleCount = 8;
  renderProducts();
});

document.querySelectorAll("[data-category]").forEach(card => card.addEventListener("click", () => {
  activeFilter = card.dataset.category;
  document.querySelectorAll("#filterTabs button").forEach(b => b.classList.toggle("active", b.dataset.filter === activeFilter));
  document.getElementById("products").scrollIntoView({ behavior: "smooth" });
  renderProducts();
}));

document.getElementById("searchForm").addEventListener("submit", e => {
  e.preventDefault();
  activeFilter = document.getElementById("categorySelect").value;
  document.querySelectorAll("#filterTabs button").forEach(b => b.classList.toggle("active", b.dataset.filter === activeFilter));
  document.getElementById("products").scrollIntoView({ behavior: "smooth" });
  renderProducts();
});
document.getElementById("searchInput").addEventListener("input", renderProducts);

document.getElementById("cartBtn").addEventListener("click", openCart);
document.getElementById("closeCart").addEventListener("click", closeAll);
document.getElementById("continueBtn").addEventListener("click", closeAll);
overlay.addEventListener("click", closeAll);

cartItems.addEventListener("click", e => {
  const inc = e.target.closest("[data-inc]");
  const dec = e.target.closest("[data-dec]");
  const remove = e.target.closest("[data-remove]");
  if (inc) cart.find(i => i.id === Number(inc.dataset.inc)).qty++;
  if (dec) {
    const item = cart.find(i => i.id === Number(dec.dataset.dec));
    item.qty--;
    if (item.qty <= 0) cart = cart.filter(i => i.id !== item.id);
  }
  if (remove) cart = cart.filter(i => i.id !== Number(remove.dataset.remove));
  if (inc || dec || remove) saveCart();
});

document.getElementById("checkoutBtn").addEventListener("click", () => {
  if (!cart.length) { showToast("প্রথমে পণ্য যোগ করুন"); return; }
  cartDrawer.classList.remove("open");
  checkoutModal.classList.add("open");
  overlay.classList.add("show");
  document.body.classList.add("locked");
});
document.getElementById("modalClose").addEventListener("click", closeAll);
document.getElementById("productModalClose").addEventListener("click", closeAll);
document.getElementById("checkoutForm").addEventListener("submit", async e => {
  e.preventDefault();
  const form = new FormData(e.target);
  const payment = form.get("payment");
  const transaction = form.get("transaction")?.trim();
  if ((payment === "বিকাশ" || payment === "নগদ") && !transaction) {
    showToast("বিকাশ / নগদ লেনদেন আইডি লিখুন");
    return;
  }
  const orderPayload = {
    name: form.get("name"),
    phone: form.get("phone"),
    address: form.get("address"),
    payment,
    transaction: transaction || "-",
    items: cart.map(item => ({ id: item.id, name: item.name, qty: item.qty, price: item.price }))
  };
  try {
    const response = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(orderPayload)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "অর্ডার পাঠানো যায়নি");
    closeAll();
    cart = [];
    saveCart();
    showToast(`অর্ডার সফল! আইডি: ${result.order.id}`);
    e.target.reset();
  } catch (error) {
    const fallbackOrder = {
      id: "UKS-" + Date.now().toString().slice(-8),
      createdAt: new Date().toISOString(),
      name: form.get("name"),
      phone: form.get("phone"),
      address: form.get("address"),
      payment,
      transaction: transaction || "-",
      items: orderPayload.items,
      total: orderPayload.items.reduce((sum, item) => sum + item.price * item.qty, 0),
      status: "নতুন"
    };
    const localOrders = JSON.parse(localStorage.getItem("uks-orders") || "[]");
    localOrders.unshift(fallbackOrder);
    localStorage.setItem("uks-orders", JSON.stringify(localOrders));
    closeAll();
    cart = [];
    saveCart();
    showToast(`অর্ডার নেওয়া হয়েছে: ${fallbackOrder.id}`);
    e.target.reset();
  }
});

document.getElementById("loadMore").addEventListener("click", () => {
  visibleCount = products.length;
  renderProducts();
  document.getElementById("loadMore").style.display = "none";
});

document.getElementById("menuBtn").addEventListener("click", () => {
  const nav = document.getElementById("nav");
  nav.classList.toggle("open");
  if (window.innerWidth <= 760) document.querySelector(".header").classList.remove("search-open");
});

document.getElementById("accountBtn").addEventListener("click", () => showToast("অ্যাকাউন্ট লগইন শিগগিরই আসছে"));
document.getElementById("newsletterForm").addEventListener("submit", e => {
  e.preventDefault();
  showToast("সাবস্ক্রাইব করা হয়েছে!");
  e.target.reset();
});

document.querySelectorAll(".nav a").forEach(a => a.addEventListener("click", () => document.getElementById("nav").classList.remove("open")));

document.querySelector("select[name='payment']").addEventListener("change", e => {
  const isMobilePayment = e.target.value === "বিকাশ" || e.target.value === "নগদ";
  document.getElementById("paymentInfo").innerHTML = isMobilePayment
    ? `${e.target.value} সেন্ড মানি / পেমেন্ট নম্বর: <strong>01794977927</strong>`
    : "ক্যাশ অন ডেলিভারি বা কার্ড পেমেন্ট নির্বাচন করুন";
});

let countdownSeconds = 2 * 86400 + 14 * 3600 + 36 * 60 + 48;
setInterval(() => {
  countdownSeconds = Math.max(0, countdownSeconds - 1);
  const days = Math.floor(countdownSeconds / 86400);
  const hours = Math.floor((countdownSeconds % 86400) / 3600);
  const mins = Math.floor((countdownSeconds % 3600) / 60);
  const secs = countdownSeconds % 60;
  const values = [days, hours, mins, secs].map(v => String(v).padStart(2, "0"));
  document.querySelectorAll("#countdown strong").forEach((el, i) => el.textContent = values[i]);
}, 1000);

updateCart();
renderProducts();

fetch("/api/products", { cache: "no-store" })
  .then(response => response.json())
  .then(result => {
    if (Array.isArray(result.products) && result.products.length) {
      products = result.products;
      renderProducts();
    }
  })
  .catch(() => {});

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch(() => {});
}

let deferredInstallPrompt;
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  const installButton = document.getElementById("installApp");
  if (installButton) installButton.hidden = false;
});

document.getElementById("installApp")?.addEventListener("click", async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  document.getElementById("installApp").hidden = true;
});
