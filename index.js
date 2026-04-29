const express = require("express");
const cors = require("cors");
const { v4: uuidv4 } = require("uuid");

const app = express();
app.use(cors());
app.use(express.json());

// ✅ Root route added
app.get("/", (req, res) => {
  res.send("Laundry API is running 🚀");
});

// In-memory store
let orders = [];

// Garment price config
const GARMENT_PRICES = {
  Shirt: 40,
  Pants: 60,
  Saree: 150,
  Suit: 200,
  Jacket: 120,
  Kurta: 70,
  Dress: 100,
  Bedsheet: 80,
  Towel: 30,
  Blanket: 180,
};

const VALID_STATUSES = ["RECEIVED", "PROCESSING", "READY", "DELIVERED"];

// Helpers
function calcTotal(garments) {
  return garments.reduce((sum, g) => {
    const price = GARMENT_PRICES[g.type] || 0;
    return sum + price * g.qty;
  }, 0);
}

function genOrderId() {
  return "ORD-" + uuidv4().replace(/-/g, "").slice(0, 8).toUpperCase();
}

// POST /orders
app.post("/orders", (req, res) => {
  const { name, phone, garments } = req.body;

  if (!name || !phone || !garments || !Array.isArray(garments) || garments.length === 0) {
    return res.status(400).json({ error: "name, phone, and garments[] are required" });
  }

  if (!/^\d{10}$/.test(phone)) {
    return res.status(400).json({ error: "phone must be a 10-digit number" });
  }

  for (const g of garments) {
    if (!g.type || !g.qty || g.qty < 1) {
      return res.status(400).json({ error: "Each garment must have type and qty >= 1" });
    }
    if (!GARMENT_PRICES[g.type]) {
      return res.status(400).json({
        error: `Unknown garment type: ${g.type}. Valid: ${Object.keys(GARMENT_PRICES).join(", ")}`
      });
    }
  }

  const total = calcTotal(garments);
  const estimatedDelivery = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();

  const order = {
    id: genOrderId(),
    name,
    phone,
    garments,
    total,
    status: "RECEIVED",
    createdAt: new Date().toISOString(),
    estimatedDelivery,
  };

  orders.push(order);

  res.status(201).json({
    message: "Order created successfully",
    orderId: order.id,
    total,
    estimatedDelivery,
    order,
  });
});

// GET /orders
app.get("/orders", (req, res) => {
  const { status, name, phone, garment } = req.query;

  let result = [...orders];

  if (status) {
    if (!VALID_STATUSES.includes(status.toUpperCase())) {
      return res.status(400).json({ error: `Invalid status. Valid: ${VALID_STATUSES.join(", ")}` });
    }
    result = result.filter((o) => o.status === status.toUpperCase());
  }

  if (name) {
    result = result.filter((o) =>
      o.name.toLowerCase().includes(name.toLowerCase())
    );
  }

  if (phone) {
    result = result.filter((o) => o.phone.includes(phone));
  }

  if (garment) {
    result = result.filter((o) =>
      o.garments.some((g) =>
        g.type.toLowerCase().includes(garment.toLowerCase())
      )
    );
  }

  res.json({ total: result.length, orders: result });
});

// GET /orders/:id
app.get("/orders/:id", (req, res) => {
  const order = orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: "Order not found" });
  res.json(order);
});

// PATCH /orders/:id/status
app.patch("/orders/:id/status", (req, res) => {
  const { status } = req.body;

  if (!status || !VALID_STATUSES.includes(status.toUpperCase())) {
    return res.status(400).json({ error: `Invalid status. Valid: ${VALID_STATUSES.join(", ")}` });
  }

  const order = orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: "Order not found" });

  order.status = status.toUpperCase();
  order.updatedAt = new Date().toISOString();

  res.json({ message: "Status updated", order });
});

// GET /dashboard
app.get("/dashboard", (req, res) => {
  const totalOrders = orders.length;
  const totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);

  const ordersPerStatus = {};
  VALID_STATUSES.forEach((s) => {
    ordersPerStatus[s] = orders.filter((o) => o.status === s).length;
  });

  const today = new Date().toDateString();

  const ordersToday = orders.filter(
    (o) => new Date(o.createdAt).toDateString() === today
  ).length;

  const revenueToday = orders
    .filter((o) => new Date(o.createdAt).toDateString() === today)
    .reduce((sum, o) => sum + o.total, 0);

  res.json({
    totalOrders,
    totalRevenue,
    ordersPerStatus,
    ordersToday,
    revenueToday,
  });
});

// GET /garments
app.get("/garments", (req, res) => {
  res.json(GARMENT_PRICES);
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`FreshPress API running on http://localhost:${PORT}`);
});