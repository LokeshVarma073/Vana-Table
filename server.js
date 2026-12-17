require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, "public");
const DATA = path.join(ROOT, "data");
const PRODUCTS = path.join(DATA, "products.json");
const ENQUIRIES = path.join(DATA, "enquiries.json");
const CUSTOMERS = path.join(DATA, "customers.json");
const ORDERS = path.join(DATA, "orders.json");
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const COOKIE_NAME = "vanatable_admin";
const CUSTOMER_COOKIE = "vanatable_customer";
const SESSION_SECRET = process.env.SESSION_SECRET || "";
const production = process.env.NODE_ENV === "production";

if (production && (!SESSION_SECRET || SESSION_SECRET.length < 32)) {
  throw new Error("SESSION_SECRET must be set to a unique random value of at least 32 characters in production.");
}

app.disable("x-powered-by");
app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
app.use(express.json({ limit: "40kb" }));
app.use(express.urlencoded({ extended: false, limit: "20kb" }));
app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, limit: 180, standardHeaders: "draft-7", legacyHeaders: false }));
app.use("/api/customer", rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: "draft-7", legacyHeaders: false }));
app.use(express.static(PUBLIC));

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return fallback; }
}
function writeJson(file, value) {
  fs.mkdirSync(DATA, { recursive: true });
  const tmp = file + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2));
  fs.renameSync(tmp, file);
}
function safeText(v, max = 1000) { return String(v ?? "").trim().slice(0, max); }
function validEmail(email) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); }
function sign(value) {
  const secret = SESSION_SECRET || "local-development-only-secret-change-before-deploy";
  return crypto.createHmac("sha256", secret).update(value).digest("hex");
}
function getCookie(req, name) {
  const raw = (req.headers.cookie || "").split(";").map(x => x.trim()).find(x => x.startsWith(name + "="));
  if (!raw) return null;
  try { return decodeURIComponent(raw.slice(name.length + 1)); } catch { return null; }
}
function safeEqual(a, b) {
  const aa = Buffer.from(String(a || "")), bb = Buffer.from(String(b || ""));
  return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
}
function readSignedSession(req, cookieName) {
  const value = getCookie(req, cookieName);
  if (!value) return null;
  const parts = value.split(".");
  if (parts.length !== 3) return null;
  const [expiry, subject, signature] = parts;
  if (!/^\d+$/.test(expiry) || Number(expiry) < Date.now()) return null;
  if (!safeEqual(signature, sign(expiry + "." + subject))) return null;
  return { subject, expiry: Number(expiry) };
}
function setSession(res, cookieName, subject, hours = 8) {
  const expiry = String(Date.now() + hours * 60 * 60 * 1000);
  const value = `${expiry}.${subject}.${sign(expiry + "." + subject)}`;
  res.setHeader("Set-Cookie", `${cookieName}=${encodeURIComponent(value)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${hours * 3600}${production ? "; Secure" : ""}`);
}
function clearSession(res, cookieName) {
  res.setHeader("Set-Cookie", `${cookieName}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${production ? "; Secure" : ""}`);
}
function requireAdmin(req, res, next) {
  const session = readSignedSession(req, COOKIE_NAME);
  if (!session || session.subject !== "admin") return res.status(401).json({ error: "Please log in again." });
  next();
}
function currentCustomer(req) {
  const session = readSignedSession(req, CUSTOMER_COOKIE);
  if (!session) return null;
  return readJson(CUSTOMERS, []).find(c => c.id === session.subject) || null;
}
function requireCustomer(req, res, next) {
  const customer = currentCustomer(req);
  if (!customer) return res.status(401).json({ error: "Please sign in to view your account." });
  req.customer = customer;
  next();
}
function publicCustomer(c) {
  return { id: c.id, name: c.name, email: c.email, phone: c.phone || "" };
}
function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
}
function verifyPassword(password, record) {
  const candidate = crypto.scryptSync(password, record.salt, 64).toString("hex");
  return safeEqual(candidate, record.hash);
}
function newId(prefix) {
  return prefix + "-" + Date.now().toString(36).toUpperCase() + "-" + crypto.randomBytes(3).toString("hex").toUpperCase();
}

app.get("/api/health", (_req, res) => res.json({ ok: true, service: "storefront", version: "3.0.0" }));
app.get("/api/products", (_req, res) => res.json(readJson(PRODUCTS, []).filter(p => p.active !== false)));

// Optional customer accounts. Guests can still submit enquiries and orders.
app.post("/api/customer/register", (req, res) => {
  const name = safeText(req.body?.name, 100);
  const email = safeText(req.body?.email, 160).toLowerCase();
  const phone = safeText(req.body?.phone, 40);
  const password = String(req.body?.password || "");
  if (!name || !validEmail(email) || password.length < 8 || password.length > 128) {
    return res.status(400).json({ error: "Enter your name, a valid email and a password of at least 8 characters." });
  }
  const rows = readJson(CUSTOMERS, []);
  if (rows.some(c => c.email === email)) return res.status(409).json({ error: "An account with this email already exists. Please sign in." });
  const credentials = hashPassword(password);
  const customer = { id: newId("CUS"), name, email, phone, ...credentials, createdAt: new Date().toISOString() };
  rows.push(customer); writeJson(CUSTOMERS, rows);
  setSession(res, CUSTOMER_COOKIE, customer.id, 24 * 7);
  res.status(201).json({ ok: true, customer: publicCustomer(customer) });
});
app.post("/api/customer/login", (req, res) => {
  const email = safeText(req.body?.email, 160).toLowerCase();
  const password = String(req.body?.password || "");
  const customer = readJson(CUSTOMERS, []).find(c => c.email === email);
  if (!customer || !verifyPassword(password, customer)) return res.status(401).json({ error: "Email or password is incorrect." });
  setSession(res, CUSTOMER_COOKIE, customer.id, 24 * 7);
  res.json({ ok: true, customer: publicCustomer(customer) });
});
app.post("/api/customer/logout", (_req, res) => { clearSession(res, CUSTOMER_COOKIE); res.json({ ok: true }); });
app.get("/api/customer/session", (req, res) => {
  const customer = currentCustomer(req);
  if (!customer) return res.status(401).json({ error: "Not signed in." });
  res.json({ ok: true, customer: publicCustomer(customer) });
});
app.get("/api/customer/orders", requireCustomer, (req, res) => {
  const rows = readJson(ORDERS, []).filter(o => o.customerId === req.customer.id);
  res.json(rows);
});

app.post("/api/enquiries", (req, res) => {
  const body = req.body || {};
  const name = safeText(body.name, 100), phone = safeText(body.phone, 40);
  const email = safeText(body.email, 160), type = safeText(body.type || "Product enquiry", 60);
  const message = safeText(body.message, 3000), product = safeText(body.product, 160);
  const quantity = safeText(body.quantity, 100), company = safeText(body.company, 160);
  if (!name || !phone) return res.status(400).json({ error: "Name and phone number are required." });
  if (email && !validEmail(email)) return res.status(400).json({ error: "Please enter a valid email address." });
  if (body.website) return res.status(400).json({ error: "Invalid submission." });
  const products = readJson(PRODUCTS, []);
  const items = Array.isArray(body.items) ? body.items.slice(0, 40).map(i => {
    const p = products.find(x => x.id === safeText(i.id, 100));
    if (!p) return null;
    return { id: p.id, name: p.name, quantity: Math.max(1, Math.min(9999, Number(i.quantity) || 1)) };
  }).filter(Boolean) : [];
  const enquiries = readJson(ENQUIRIES, []);
  const enquiry = { id: newId("ENQ"), name, phone, email, company, type, product, quantity, message, items,
    status: "New", createdAt: new Date().toISOString() };
  enquiries.unshift(enquiry); writeJson(ENQUIRIES, enquiries);
  res.status(201).json({ ok: true, id: enquiry.id, message: "Your enquiry has been received." });
});

// Orders are order requests only until the merchant confirms availability, final pricing and payment.
// No card/payment data is collected or stored in this version.
app.post("/api/orders", (req, res) => {
  const body = req.body || {};
  const name = safeText(body.name, 100), phone = safeText(body.phone, 40);
  const email = safeText(body.email, 160).toLowerCase(), company = safeText(body.company, 160);
  const address = safeText(body.address, 500), notes = safeText(body.notes, 1200);
  if (!name || !phone || !address) return res.status(400).json({ error: "Name, phone and delivery address are required." });
  if (email && !validEmail(email)) return res.status(400).json({ error: "Please enter a valid email address." });
  if (!Array.isArray(body.items) || !body.items.length || body.items.length > 40) return res.status(400).json({ error: "Add at least one product to your bag." });
  const catalogue = readJson(PRODUCTS, []);
  const items = [];
  for (const item of body.items) {
    const product = catalogue.find(p => p.id === safeText(item.id, 100) && p.active !== false);
    const quantity = Math.floor(Number(item.quantity));
    if (!product || !Number.isFinite(quantity) || quantity < 1 || quantity > 9999) continue;
    const price = Number.isFinite(Number(product.price)) && product.price !== null ? Number(product.price) : null;
    items.push({ id: product.id, name: product.name, quantity, unitPrice: price });
  }
  if (!items.length) return res.status(400).json({ error: "Your bag has no available products. Please refresh and try again." });
  const customer = currentCustomer(req);
  const priced = items.every(i => i.unitPrice !== null);
  const total = priced ? items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0) : null;
  const orders = readJson(ORDERS, []);
  const order = {
    id: newId("ORD"), customerId: customer?.id || null,
    customerName: name, email, phone, company, address, notes, items,
    total, currency: safeText(process.env.CURRENCY || "INR", 3),
    status: "Received", paymentStatus: "Payment not configured",
    createdAt: new Date().toISOString()
  };
  orders.unshift(order); writeJson(ORDERS, orders);
  res.status(201).json({ ok: true, id: order.id, status: order.status, total: order.total });
});

app.post("/api/admin/login", (req, res) => {
  if (!ADMIN_PASSWORD) return res.status(503).json({ error: "Admin password is not configured. Set ADMIN_PASSWORD in the hosting environment." });
  const supplied = Buffer.from(String(req.body?.password || ""));
  const expected = Buffer.from(ADMIN_PASSWORD);
  if (supplied.length !== expected.length || !crypto.timingSafeEqual(supplied, expected)) return res.status(401).json({ error: "Incorrect password." });
  setSession(res, COOKIE_NAME, "admin", 8);
  res.json({ ok: true });
});
app.post("/api/admin/logout", (_req, res) => { clearSession(res, COOKIE_NAME); res.json({ ok: true }); });
app.get("/api/admin/session", requireAdmin, (_req, res) => res.json({ ok: true }));
app.get("/api/admin/enquiries", requireAdmin, (_req, res) => res.json(readJson(ENQUIRIES, [])));
app.patch("/api/admin/enquiries/:id", requireAdmin, (req, res) => {
  const rows = readJson(ENQUIRIES, []), row = rows.find(x => x.id === req.params.id);
  if (!row) return res.status(404).json({ error: "Enquiry not found." });
  if (!["New", "Contacted", "Quoted", "Closed"].includes(req.body?.status)) return res.status(400).json({ error: "Invalid status." });
  row.status = req.body.status; writeJson(ENQUIRIES, rows); res.json({ ok: true });
});
app.get("/api/admin/orders", requireAdmin, (_req, res) => res.json(readJson(ORDERS, [])));
app.patch("/api/admin/orders/:id", requireAdmin, (req, res) => {
  const rows = readJson(ORDERS, []), row = rows.find(x => x.id === req.params.id);
  if (!row) return res.status(404).json({ error: "Order not found." });
  const allowed = ["Received", "Confirming availability", "Quoted", "Confirmed", "Dispatched", "Completed", "Cancelled"];
  if (req.body.status !== undefined) {
    if (!allowed.includes(req.body.status)) return res.status(400).json({ error: "Invalid order status." });
    row.status = req.body.status;
  }
  if (req.body.paymentStatus !== undefined) {
    const payments = ["Payment not configured", "Awaiting payment", "Paid", "Refunded"];
    if (!payments.includes(req.body.paymentStatus)) return res.status(400).json({ error: "Invalid payment status." });
    row.paymentStatus = req.body.paymentStatus;
  }
  writeJson(ORDERS, rows); res.json({ ok: true, order: row });
});
app.get("/api/admin/products", requireAdmin, (_req, res) => res.json(readJson(PRODUCTS, [])));
app.put("/api/admin/products/:id", requireAdmin, (req, res) => {
  const rows = readJson(PRODUCTS, []), row = rows.find(x => x.id === req.params.id);
  if (!row) return res.status(404).json({ error: "Product not found." });
  for (const key of ["name", "category", "material", "description", "pack", "image"]) {
    if (req.body[key] !== undefined) row[key] = safeText(req.body[key], key === "description" ? 1000 : 300);
  }
  if (req.body.price !== undefined) row.price = req.body.price === null || req.body.price === "" ? null : Math.max(0, Number(req.body.price) || 0);
  if (req.body.active !== undefined) row.active = Boolean(req.body.active);
  if (req.body.featured !== undefined) row.featured = Boolean(req.body.featured);
  writeJson(PRODUCTS, rows); res.json({ ok: true, product: row });
});
app.post("/api/admin/products", requireAdmin, (req, res) => {
  const name = safeText(req.body?.name, 120);
  if (!name) return res.status(400).json({ error: "Product name is required." });
  const rows = readJson(PRODUCTS, []);
  const id = safeText(req.body.id, 100).toLowerCase().replace(/[^a-z0-9-]/g, "-") || "product-" + Date.now();
  if (rows.some(x => x.id === id)) return res.status(409).json({ error: "Product ID already exists." });
  const product = { id, name, category: safeText(req.body.category || "Other", 60),
    material: safeText(req.body.material, 120), description: safeText(req.body.description, 1000),
    pack: safeText(req.body.pack || "Confirm on enquiry", 120), price: null,
    featured: false, active: true, image: "/assets/hero-tableware.png" };
  rows.push(product); writeJson(PRODUCTS, rows); res.status(201).json(product);
});
app.delete("/api/admin/products/:id", requireAdmin, (req, res) => {
  const rows = readJson(PRODUCTS, []), row = rows.find(x => x.id === req.params.id);
  if (!row) return res.status(404).json({ error: "Product not found." });
  row.active = false; writeJson(PRODUCTS, rows); res.json({ ok: true });
});

app.get("/admin", (_req, res) => res.sendFile(path.join(PUBLIC, "admin.html")));
app.get("*", (_req, res) => res.sendFile(path.join(PUBLIC, "index.html")));
app.listen(PORT, () => console.log(`VANA TABLE listening on port ${PORT}`));
