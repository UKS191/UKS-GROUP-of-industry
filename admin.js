const loginScreen = document.getElementById("loginScreen");
const adminShell = document.getElementById("adminShell");
const loginForm = document.getElementById("loginForm");
const loginError = document.getElementById("loginError");
let orders = [];
let adminProducts = [];

function formatBdt(value) {
  return new Intl.NumberFormat("bn-BD").format(value) + "৳";
}

function showAdmin() {
  loginScreen.hidden = true;
  adminShell.hidden = false;
  loginScreen.style.display = "none";
  adminShell.style.display = "grid";
  loadOrders();
}

loginForm.addEventListener("submit", async event => {
  event.preventDefault();
  const username = document.getElementById("adminUser").value.trim();
  const password = document.getElementById("adminPin").value;
  try {
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "লগইন ব্যর্থ");
    sessionStorage.setItem("uks-admin-session", "active");
    showAdmin();
  } catch (error) {
    loginError.textContent = error.message;
  }
});

document.getElementById("logoutBtn").addEventListener("click", async () => {
  await fetch("/api/admin/logout", { method: "POST" });
  sessionStorage.removeItem("uks-admin-session");
  location.reload();
});

const productManager = document.getElementById("productManager");
const tableWrap = document.querySelector(".table-wrap");
const toolbar = document.querySelector(".toolbar");

document.querySelectorAll(".sidebar nav button").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".sidebar nav button").forEach(item => item.classList.remove("active"));
    button.classList.add("active");
    const view = button.dataset.view;
    document.getElementById("viewTitle").textContent = view === "orders" ? "অর্ডার সমূহ" : view === "products" ? "পণ্য পরিচালনা" : "কাস্টমার";
    const productView = view === "products";
    productManager.hidden = !productView;
    tableWrap.hidden = productView;
    toolbar.hidden = productView;
    if (productView) loadAdminProducts();
  });
});

async function loadAdminProducts() {
  try {
    const response = await fetch("/api/admin/products", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "পণ্য লোড হয়নি");
    adminProducts = result.products;
    renderAdminProducts();
  } catch (error) {
    document.getElementById("adminProductGrid").innerHTML = `<p>${error.message}</p>`;
  }
}

function renderAdminProducts() {
  document.getElementById("adminProductGrid").innerHTML = adminProducts.length ? adminProducts.map(product => `
    <article class="admin-product-card">
      <img src="${product.image}" alt="${product.name}" />
      <div>
        <small>${product.category}</small>
        <h3>${product.name}</h3>
        <strong>${formatBdt(product.price)}</strong>
        <div class="admin-product-actions">
          <button data-edit-product="${product.id}">সম্পাদনা</button>
          <button data-delete-product="${product.id}">ডিলিট</button>
        </div>
      </div>
    </article>
  `).join("") : `<p>এখনো কোনো পণ্য নেই</p>`;
}

const productEditorModal = document.getElementById("productEditorModal");
const productEditor = document.getElementById("productEditor");

document.getElementById("addProductBtn").addEventListener("click", () => openProductEditor());
document.getElementById("editorClose").addEventListener("click", () => productEditorModal.hidden = true);

function openProductEditor(product) {
  productEditor.reset();
  document.getElementById("editorTitle").textContent = product ? "পণ্য সম্পাদনা করুন" : "নতুন পণ্য যোগ করুন";
  productEditor.elements.id.value = product?.id || "";
  productEditor.elements.name.value = product?.name || "";
  productEditor.elements.category.value = product?.category || "fashion";
  productEditor.elements.price.value = product?.price || "";
  productEditor.elements.oldPrice.value = product?.oldPrice || "";
  productEditor.elements.tag.value = product?.tag || "";
  productEditor.elements.rating.value = product?.rating || 5;
  productEditor.elements.reviews.value = product?.reviews || 0;
  productEditor.elements.description.value = product?.description || "";
  productEditor.elements.image.value = product?.image || "";
  productEditorModal.hidden = false;
}

document.getElementById("adminProductGrid").addEventListener("click", async event => {
  const editButton = event.target.closest("[data-edit-product]");
  const deleteButton = event.target.closest("[data-delete-product]");
  if (editButton) {
    openProductEditor(adminProducts.find(product => Number(product.id) === Number(editButton.dataset.editProduct)));
  }
  if (deleteButton && confirm("এই পণ্যটি ডিলিট করবেন?")) {
    const response = await fetch(`/api/admin/products/${encodeURIComponent(deleteButton.dataset.deleteProduct)}`, { method: "DELETE" });
    if (response.ok) loadAdminProducts();
  }
});

productEditor.addEventListener("submit", async event => {
  event.preventDefault();
  const form = new FormData(productEditor);
  const payload = {
    id: form.get("id") ? Number(form.get("id")) : undefined,
    name: form.get("name"),
    category: form.get("category"),
    price: Number(form.get("price")),
    oldPrice: Number(form.get("oldPrice")) || Number(form.get("price")),
    rating: Number(form.get("rating")) || 5,
    reviews: Number(form.get("reviews")) || 0,
    tag: form.get("tag"),
    description: form.get("description"),
    image: form.get("image")
  };
  const file = form.get("imageFile");
  if (file && file.size) {
    payload.imageData = await new Promise(resolve => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(file);
    });
  }
  try {
    const response = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "পণ্য সেভ হয়নি");
    productEditorModal.hidden = true;
    await loadAdminProducts();
  } catch (error) {
    alert(error.message);
  }
});

async function loadOrders() {
  try {
    const response = await fetch("/api/admin/orders", { cache: "no-store" });
    if (response.status === 401) {
      sessionStorage.removeItem("uks-admin-session");
      loginScreen.hidden = false;
      adminShell.hidden = true;
      loginScreen.style.display = "grid";
      adminShell.style.display = "none";
      return;
    }
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "অর্ডার লোড হয়নি");
    orders = result.orders;
    renderOrders();
  } catch (error) {
    document.getElementById("ordersTable").innerHTML = `<tr><td class="empty-row" colspan="7">${error.message}</td></tr>`;
  }
}

function renderOrders() {
  const search = document.getElementById("orderSearch").value.trim().toLowerCase();
  const status = document.getElementById("statusFilter").value;
  const filtered = orders.filter(order => {
    const matchesStatus = status === "all" || order.status === status;
    const matchesSearch = !search || [order.id, order.name, order.phone, order.address].some(value => String(value).toLowerCase().includes(search));
    return matchesStatus && matchesSearch;
  });

  document.getElementById("newCount").textContent = orders.filter(order => order.status === "নতুন").length;
  document.getElementById("salesTotal").textContent = formatBdt(orders.reduce((sum, order) => sum + Number(order.total || 0), 0));

  document.getElementById("ordersTable").innerHTML = filtered.length ? filtered.map(order => `
    <tr>
      <td><b>${order.id}</b><br /><small>${order.createdAt}</small></td>
      <td><span class="customer-name">${order.name}</span><br /><span class="order-phone">${order.phone}</span><br /><small>${order.address}</small></td>
      <td class="items">${order.items.map(item => `${item.name} × ${item.qty}`).join("<br />")}</td>
      <td>${order.payment}<br /><small>${order.transaction}</small><br /><b>${order.paymentStatus || "যাচাই প্রয়োজন"}</b></td>
      <td><b>${formatBdt(order.total)}</b></td>
      <td>
        <span class="status ${order.status === "ডেলিভারি সম্পন্ন" ? "done" : order.status === "ডেলিভারিতে পাঠানো হয়েছে" ? "sent" : ""}">${order.status}</span><br /><br />
        <select class="action-select" data-payment-status="${order.id}">
          <option value="যাচাই প্রয়োজন" ${order.paymentStatus === "যাচাই প্রয়োজন" ? "selected" : ""}>পেমেন্ট যাচাই</option>
          <option value="পেমেন্ট পেয়েছি" ${order.paymentStatus === "পেমেন্ট পেয়েছি" ? "selected" : ""}>পেমেন্ট পেয়েছি</option>
          <option value="যাচাই করা যায়নি" ${order.paymentStatus === "যাচাই করা যায়নি" ? "selected" : ""}>পেমেন্ট হয়নি</option>
        </select>
      </td>
      <td><select class="action-select" data-order-status="${order.id}">
        <option value="নতুন" ${order.status === "নতুন" ? "selected" : ""}>নতুন</option>
        <option value="ডেলিভারিতে পাঠানো হয়েছে" ${order.status === "ডেলিভারিতে পাঠানো হয়েছে" ? "selected" : ""}>ডেলিভারিতে পাঠানো</option>
        <option value="ডেলিভারি সম্পন্ন" ${order.status === "ডেলিভারি সম্পন্ন" ? "selected" : ""}>ডেলিভারি সম্পন্ন</option>
      </select></td>
    </tr>
  `).join("") : `<tr><td class="empty-row" colspan="7">কোনো অর্ডার পাওয়া যায়নি</td></tr>`;
}

document.getElementById("orderSearch").addEventListener("input", renderOrders);
document.getElementById("statusFilter").addEventListener("change", renderOrders);

async function updateOrder(id, body) {
  const response = await fetch(`/api/admin/orders/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  if (!response.ok) throw new Error("অর্ডার আপডেট হয়নি");
  await loadOrders();
}

document.getElementById("ordersTable").addEventListener("change", async event => {
  const statusSelect = event.target.closest("[data-order-status]");
  const paymentSelect = event.target.closest("[data-payment-status]");
  try {
    if (statusSelect) await updateOrder(statusSelect.dataset.orderStatus, { status: statusSelect.value });
    if (paymentSelect) await updateOrder(paymentSelect.dataset.paymentStatus, { paymentStatus: paymentSelect.value });
  } catch (error) {
    loginError.textContent = error.message;
  }
});

setInterval(() => {
  if (sessionStorage.getItem("uks-admin-session") === "active") loadOrders();
}, 5000);

if (sessionStorage.getItem("uks-admin-session") === "active") showAdmin();
