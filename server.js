const http = require("http");
const fs = require("fs");
const path = require("path");

const root = __dirname;
const dataDir = path.join(root, ".data");
const ordersFile = path.join(dataDir, "orders.json");
const productsFile = path.join(dataDir, "products.json");
const port = process.env.PORT || 4173;
const adminUser = process.env.ADMIN_USER || "admin";
const adminPin = process.env.ADMIN_PIN || "1234";
const sessions = new Set();
const privateAdminHosts = [
  "localhost",
  "127.0.0.1",
  "0931ee25-a8cd-42a1-9d5a-c24c0ec81225--4173.westus2.adcproxy.io"
];

fs.mkdirSync(dataDir, { recursive: true });
if (!fs.existsSync(ordersFile)) fs.writeFileSync(ordersFile, "[]");
if (!fs.existsSync(productsFile)) fs.writeFileSync(productsFile, "[]");

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); }
  catch { return []; }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => {
      body += chunk;
      if (body.length > 1e6) req.destroy();
    });
    req.on("end", () => {
      try { resolve(body ? JSON.parse(body) : {}); }
      catch { reject(new Error("Invalid JSON")); }
    });
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(data));
}

function cookieValue(req, name) {
  const cookie = (req.headers.cookie || "").split(";").map(part => part.trim()).find(part => part.startsWith(name + "="));
  return cookie ? decodeURIComponent(cookie.slice(name.length + 1)) : "";
}

function isAdmin(req) {
  return sessions.has(cookieValue(req, "uks_admin"));
}

function isPrivateAdminHost(req) {
  const host = (req.headers.host || "").toLowerCase();
  return privateAdminHosts.some(name => host === name || host.startsWith(name + ":"));
}

const mime = {
  ".html":"text/html; charset=utf-8",
  ".css":"text/css; charset=utf-8",
  ".js":"text/javascript; charset=utf-8",
  ".svg":"image/svg+xml",
  ".jpg":"image/jpeg",
  ".jpeg":"image/jpeg",
  ".png":"image/png",
  ".webp":"image/webp",
  ".webmanifest":"application/manifest+json"
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  if (!isPrivateAdminHost(req) && (
    url.pathname === "/admin.html" ||
    url.pathname === "/admin.css" ||
    url.pathname === "/admin.js" ||
    url.pathname === "/admin-manifest.webmanifest" ||
    url.pathname.startsWith("/api/admin")
  )) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    return res.end("Not Found");
  }

  if (req.method === "GET" && url.pathname === "/api/products") {
    return sendJson(res, 200, { products: readJson(productsFile) });
  }

  if (req.method === "POST" && url.pathname === "/api/orders") {
    try {
      const body = await readBody(req);
      if (!body.name || !body.phone || !body.address || !body.payment || !Array.isArray(body.items) || !body.items.length) {
        return sendJson(res, 400, { error: "Missing required order fields" });
      }
      if ((body.payment === "বিকাশ" || body.payment === "নগদ") && !body.transaction) {
        return sendJson(res, 400, { error: "লেনদেন আইডি দিন" });
      }
      const orders = readJson(ordersFile);
      const items = body.items.slice(0, 50).map(item => ({
        id:item.id,
        name:String(item.name).slice(0,200),
        qty:Math.max(1, Number(item.qty) || 1),
        price:Number(item.price) || 0
      }));
      const order = {
        id:"UKS-" + Date.now().toString().slice(-8),
        createdAt:new Date().toISOString(),
        name:String(body.name).slice(0,100),
        phone:String(body.phone).slice(0,20),
        address:String(body.address).slice(0,500),
        payment:body.payment,
        transaction:String(body.transaction || "-").slice(0,100),
        paymentStatus:body.payment === "ক্যাশ অন ডেলিভারি" ? "যাচাই করা যায়নি" : "যাচাই প্রয়োজন",
        items,
        total:items.reduce((sum,item) => sum + item.price * item.qty, 0),
        status:"নতুন"
      };
      orders.unshift(order);
      fs.writeFileSync(ordersFile, JSON.stringify(orders, null, 2));
      return sendJson(res, 201, { order });
    } catch {
      return sendJson(res, 400, { error: "Invalid request" });
    }
  }

  if (req.method === "POST" && url.pathname === "/api/admin/login") {
    try {
      const body = await readBody(req);
      if (body.username !== adminUser || body.password !== adminPin) return sendJson(res, 401, { error:"ভুল ইউজারনেম বা পাসওয়ার্ড" });
      const token = require("crypto").randomBytes(24).toString("hex");
      sessions.add(token);
      res.writeHead(200, {
        "Content-Type":"application/json; charset=utf-8",
        "Set-Cookie":`uks_admin=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Strict`,
        "Cache-Control":"no-store"
      });
      return res.end(JSON.stringify({ ok:true }));
    } catch {
      return sendJson(res, 400, { error:"Invalid request" });
    }
  }

  if (req.method === "POST" && url.pathname === "/api/admin/logout") {
    sessions.delete(cookieValue(req, "uks_admin"));
    res.writeHead(200, { "Set-Cookie":"uks_admin=; HttpOnly; Path=/; Max-Age=0", "Content-Type":"application/json" });
    return res.end(JSON.stringify({ ok:true }));
  }

  if (url.pathname.startsWith("/api/admin")) {
    if (!isAdmin(req)) return sendJson(res, 401, { error:"Unauthorized" });
    if (req.method === "GET" && url.pathname === "/api/admin/orders") {
      return sendJson(res, 200, { orders:readJson(ordersFile) });
    }
    if (req.method === "GET" && url.pathname === "/api/admin/products") {
      return sendJson(res, 200, { products:readJson(productsFile) });
    }
    if (req.method === "POST" && url.pathname === "/api/admin/products") {
      try {
        const body = await readBody(req);
        const products = readJson(productsFile);
        const product = {
          id:body.id ? Number(body.id) : (Math.max(0, ...products.map(item => Number(item.id) || 0)) + 1),
          name:String(body.name || "").trim().slice(0,200),
          category:String(body.category || "fashion").slice(0,50),
          price:Number(body.price) || 0,
          oldPrice:Number(body.oldPrice) || Number(body.price) || 0,
          rating:Number(body.rating) || 5,
          reviews:Number(body.reviews) || 0,
          tag:String(body.tag || "").slice(0,30),
          image:String(body.image || "assets/hero-person.jpg"),
          description:String(body.description || "").slice(0,1000)
        };
        if (!product.name || product.price <= 0) return sendJson(res, 400, { error:"নাম এবং দাম দিন" });
        if (body.id) {
          const index = products.findIndex(item => Number(item.id) === Number(body.id));
          if (index < 0) return sendJson(res, 404, { error:"Product not found" });
          products[index] = product;
        } else {
          products.push(product);
        }
        fs.writeFileSync(productsFile, JSON.stringify(products, null, 2));
        return sendJson(res, body.id ? 200 : 201, { product });
      } catch {
        return sendJson(res, 400, { error:"Invalid product" });
      }
    }
    if (req.method === "DELETE" && url.pathname.startsWith("/api/admin/products/")) {
      const id = Number(url.pathname.split("/").pop());
      const products = readJson(productsFile);
      const next = products.filter(item => Number(item.id) !== id);
      if (next.length === products.length) return sendJson(res, 404, { error:"Product not found" });
      fs.writeFileSync(productsFile, JSON.stringify(next, null, 2));
      return sendJson(res, 200, { ok:true });
    }
    if (req.method === "PATCH" && url.pathname.startsWith("/api/admin/orders/")) {
      try {
        const id = decodeURIComponent(url.pathname.split("/").pop());
        const body = await readBody(req);
        const orders = readJson(ordersFile);
        const order = orders.find(item => item.id === id);
        if (!order) return sendJson(res, 404, { error:"Order not found" });
        if (body.status) order.status = String(body.status).slice(0,50);
        if (body.paymentStatus) order.paymentStatus = String(body.paymentStatus).slice(0,50);
        fs.writeFileSync(ordersFile, JSON.stringify(orders, null, 2));
        return sendJson(res, 200, { order });
      } catch {
        return sendJson(res, 400, { error:"Invalid request" });
      }
    }
  }

  let filePath = url.pathname === "/" ? path.join(root, "index.html") : path.join(root, decodeURIComponent(url.pathname).replace(/^\/+/, ""));
  if (!filePath.startsWith(root)) return sendJson(res, 403, { error:"Forbidden" });
  fs.stat(filePath, (error, stat) => {
    if (error || !stat.isFile()) {
      res.writeHead(404, { "Content-Type":"text/plain; charset=utf-8" });
      return res.end("Not Found");
    }
    res.writeHead(200, { "Content-Type":mime[path.extname(filePath).toLowerCase()] || "application/octet-stream", "Cache-Control":"no-store" });
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(port, "0.0.0.0", () => console.log(`UKS GROUP server running on port ${port}`));
