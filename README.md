# FreshPress — Mini Laundry Order Management System

A lightweight system for a dry cleaning store to manage orders, track status, calculate billing, and view dashboard data.

---

## Setup Instructions

### Prerequisites
- Node.js v18+
- npm

### Run the Backend API

```bash
git clone <your-repo-url>
cd freshpress-laundry-oms
npm install
npm start
# API runs on http://localhost:3000
```

For development with auto-reload:
```bash
npm run dev
```

### Run the Frontend UI

The frontend is a single self-contained HTML file. Open `frontend/index.html` directly in any browser — no build step required. It uses localStorage for persistence and makes API calls to `localhost:3000` if you want to connect it to the backend.

---

## Features Implemented

### Core Features
- **Create Order** — Customer name, phone, garments with qty, auto-calculated price per item and total bill, unique Order ID generated
- **Order Status Management** — RECEIVED → PROCESSING → READY → DELIVERED (click any order to update)
- **View Orders** — List all orders, filter by status, search by name/phone
- **Basic Dashboard** — Total orders, total revenue, orders per status, today's orders

### Bonus Features
- **Search by garment type** — `GET /orders?garment=Saree`
- **Estimated delivery date** — 48 hours from order creation, shown on every order
- **Simple frontend UI** — Full single-page app with dashboard, orders list, and new order form
- **localStorage persistence** — Frontend data survives page refresh

---

## API Reference

Base URL: `http://localhost:3000`

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/orders` | Create new order |
| GET | `/orders` | List all orders (supports `?status=`, `?name=`, `?phone=`, `?garment=`) |
| GET | `/orders/:id` | Get single order |
| PATCH | `/orders/:id/status` | Update order status |
| GET | `/dashboard` | Summary stats |
| GET | `/garments` | Available garment types and prices |

### Example: Create Order
```bash
curl -X POST http://localhost:3000/orders \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Priya Sharma",
    "phone": "9876543210",
    "garments": [
      { "type": "Saree", "qty": 2 },
      { "type": "Shirt", "qty": 3 }
    ]
  }'
```

Response:
```json
{
  "message": "Order created successfully",
  "orderId": "ORD-A1B2C3D4",
  "total": 420,
  "estimatedDelivery": "2026-04-29T10:30:00.000Z",
  "order": { ... }
}
```

### Garment Prices (configurable in server/index.js)
| Garment | Price (₹) |
|---------|-----------|
| Shirt | 40 |
| Pants | 60 |
| Saree | 150 |
| Suit | 200 |
| Jacket | 120 |
| Kurta | 70 |
| Dress | 100 |
| Bedsheet | 80 |
| Towel | 30 |
| Blanket | 180 |

---

## AI Usage Report

### Tools Used
- **Claude (Anthropic)** — Primary tool for scaffolding, logic, and UI generation
- **GitHub Copilot** — Inline autocomplete for boilerplate (route handlers, validation)

### Sample Prompts Used

**Prompt 1 — Initial scaffold:**
> "Build a Node.js Express REST API for a laundry order management system. It needs: create order with garments and auto-calculated total, update status (RECEIVED/PROCESSING/READY/DELIVERED), list/filter orders by status and customer, and a dashboard endpoint with totals. Use in-memory storage."

AI generated ~80% of the route structure correctly. Had to fix: missing input validation on garment types, phone number format not validated, status comparison was case-sensitive (broke when client sent lowercase).

**Prompt 2 — Frontend:**
> "Build a single-page HTML/JS frontend for a laundry OMS. No frameworks. Features: dashboard with metrics, orders list with search/filter, new order form with garment rows. Store data in localStorage."

AI got the layout right but the garment row add/remove used `innerHTML` in a way that lost input values on re-render. Rewrote to use a proper state array and full re-render pattern.

**Prompt 3 — Validation:**
> "Add input validation to the POST /orders endpoint: phone must be 10 digits, garments must be non-empty array, each garment must have a valid type from the price list"

This worked cleanly with no fixes needed.

### What AI Got Wrong
1. **Case sensitivity bug** — status update accepted `"processing"` but stored as-is, causing filter to fail. Fixed with `.toUpperCase()`.
2. **UUID dependency** — AI used `crypto.randomUUID()` which isn't available in Node < 19. Switched to `uuid` package.
3. **Frontend re-render** — Initial approach mutated DOM directly which caused state sync issues on garment quantity changes. Fixed by maintaining a `newOrderGarments` state array and doing full re-renders.
4. **No CORS** — AI forgot to add cors middleware; POST from browser to localhost:3000 was blocked.

### What I Improved
- Added `garment` search filter (bonus feature — AI didn't include this)
- Added estimated delivery date (48h) to both API response and UI
- Seeded demo data in the frontend so evaluators see a working system immediately
- Improved error messages to be user-friendly with the list of valid values

---

## Tradeoffs

### What I Skipped
- **Authentication** — Would add JWT middleware; skipped to stay in time budget
- **Database** — In-memory only; to add MongoDB, swap the `orders` array for a `mongoose` model with the same interface
- **Pagination** — List endpoint returns all orders; fine for a small store, needs cursor-based pagination at scale
- **Order editing** — Can update status but not garment list; would need a PATCH /orders/:id endpoint

### What I'd Add With More Time
- MongoDB integration (the code structure is ready — it's a 1-layer swap)
- React frontend with proper component architecture
- SMS notification when order is READY (Twilio integration)
- Auth with bcrypt + JWT
- Deployed on Railway (free tier, zero-config Node.js)
- Order history / audit log per order
- Bulk status update for batch operations
