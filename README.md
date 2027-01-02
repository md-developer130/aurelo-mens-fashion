# AURELO — Premium Men's Fashion E-commerce

A complete, production-structured full-stack store: **React + Vite frontend**, **Node.js / Express API**, **MongoDB (Mongoose)**, **JWT auth**, and **Razorpay** payments (UPI / cards / net banking) with **Cash on Delivery**.

Brand: **AURELO** — black, beige & gold luxury aesthetic, Fraunces + Manrope typography.

```
aurelo-mens-fashion/
├── backend/                 Express API (ES modules)
│   ├── server.js            entrypoint, CORS, routes, static uploads
│   ├── .env.example         copy → .env
│   └── src/
│       ├── config/db.js     MongoDB Atlas OR in-memory fallback
│       ├── models/          User, Product, Cart, Order, Coupon, Review
│       ├── routes/          auth, products, cart, orders, payments, admin, coupons
│       ├── controllers/     business logic (orders re-price server-side!)
│       ├── middleware/      JWT protect/admin, multer image upload
│       └── seed.js          demo data (products, coupons, reviews, users)
└── frontend/                React SPA (Vite)
    └── src/
        ├── components/      Navbar, Footer, ProductCard, ui helpers
        ├── context/         StoreContext (auth + cart + wishlist + toasts)
        ├── pages/           Home, Shop, Product, Cart, Checkout, Auth, Profile…
        └── admin/           Dashboard, Products, Orders, Customers, Coupons
```

## Features

- **Storefront:** hero, category collections, featured/bestsellers, promo coupons
- **Shop:** live search, category chips, price range, bestsellers filter, 6 sort modes
- **Product:** gallery, size×stock matrix, colours, qty, stock warnings, reviews & ratings
- **Cart & wishlist:** guest localStorage → synced to MongoDB on login
- **Checkout:** saved/new addresses, coupon validation (server-side), shipping rules (free ≥ ₹999)
- **Payments:** Razorpay test-mode order creation + **HMAC signature verification on the backend** — no fake success, no card data stored, keys only in `.env`. COD supported.
- **Accounts:** register/login with bcrypt hashing, JWT, profile, address book, order history + tracking stepper, cancel order
- **Admin:** revenue dashboard (14-day chart, category split, low-stock alerts), product CRUD with **image upload** & size/colour/stock editors, order status management, customers, coupon CRUD, sales report
- **SEO/meta, loading states, form validation, error handling** throughout

## Quick start (zero MongoDB install needed)

Prerequisites: Node ≥ 18.

```powershell
# 1) Backend
cd backend
Copy-Item .env.example .env        # edit secrets (see below)
npm install
npm run seed                        # creates demo products/users/coupons
npm run dev                         # http://localhost:5000
```

```powershell
# 2) Frontend (new terminal)
cd frontend
npm install
npm run dev                         # http://localhost:5173
```

Open **http://localhost:5173**.

> **VS Code shortcut:** open this folder in VS Code and press `Ctrl+Shift+B` (or Terminal → Run Task → *AURELO: Start Full Stack*) — it runs `start.ps1`, which opens the backend and frontend servers in their own windows. Works without VS Code too: `powershell -ExecutionPolicy Bypass -File .\start.ps1`

> **No MongoDB installed?** If `MONGODB_URI` is empty, the backend auto-starts an **in-memory MongoDB** (`mongodb-memory-server`, downloads a binary on first run) and **auto-seeds demo data on startup when the DB is empty** — so just running the backend gives you a working store. Data resets on restart (re-seeded automatically); use Atlas for persistence. Set `AUTO_SEED=false` to disable.

### Demo accounts

Demo accounts can be created by running the seed script.
Use your own credentials when testing locally.
Do not use default demo credentials in production.

Admin dashboard: http://localhost:5173/admin

Seed coupons: `WELCOME10` (10% off ≥ ₹999), `AURELO20` (20% off ≥ ₹2,999), `FLAT500` (₹500 off ≥ ₹3,499)

## Environment variables

`backend/.env`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://...          # Atlas string, or empty = in-memory
JWT_SECRET=any-long-random-string-32chars+
CLIENT_URL=http://localhost:5173
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxxx # Razorpay Dashboard → Settings → API Keys (Test Mode)
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxxxxxx
```

`frontend/.env` (only for production builds): `VITE_API_URL=https://your-api.example.com` — leave empty locally (Vite proxies `/api` → `:5000`).

### Razorpay test mode

1. Create a free account at dashboard.razorpay.com, switch to **Test Mode**, copy the test key id/secret into `backend/.env`, restart the backend.
2. Checkout → choose “Pay Online” → Razorpay opens with UPI/cards/net-banking options.
3. Test UPI: use any UPI id like `success@razorpay` on the test flow, or test cards shown in Razorpay docs (e.g. `5267 3181 8797 5449`).
4. The backend verifies `razorpay_signature` (HMAC-SHA256) before marking the order **Paid** and decrementing stock. A forged/failed callback never marks an order paid.
5. With no keys configured, the UI clearly says online payments are unavailable and COD still works end-to-end.

## Persistent database (MongoDB Atlas)

1. Create a free cluster at cloud.mongodb.com → Database → Connect → copy the `mongodb+srv://` string.
2. Put it in `backend/.env` as `MONGODB_URI`, then `npm run seed` once.
3. Restarts now keep all data. (IP allowlist: `0.0.0.0/0` for local dev.)

### Atlas won't connect? Run the checker

```powershell
cd backend
npm run db:check
```

It tests DNS SRV + the Atlas handshake and tells you which step fails:

- **`ECONNREFUSED` on SRV / `querySrv`** — your router/local DNS refuses SRV lookups. The backend now forces `DNS_SERVERS=8.8.8.8,8.8.4.4` (in `backend/.env`) for `mongodb+srv://` URIs, or set your adapter DNS to `8.8.8.8`.
- **TLS `alert internal_error` / “IP that isn't whitelisted”** — Atlas → **Security → Network Access → Add IP Address → “Allow Access from Current IP Address”** → Confirm, wait 1–2 min, re-run `npm run db:check`. (TCP connects, but Atlas kills the TLS handshake for non-whitelisted IPs — your password isn't checked until this passes. Your home IP can change; re-add it when it does. `0.0.0.0/0` works for dev but allows anyone — don't use it in production.)
- **`authentication failed`** — username/password in `MONGODB_URI` is wrong, or the password contains un-encoded special characters (`@ # % : / ?` must be URL-encoded, e.g. `@` → `%40`). The DB user must exist under Atlas → Security → Database Access.

Note: if `MONGODB_URI` is set but Atlas is unreachable, the backend now **exits with this checklist instead of starting** (previously it silently fell back to in-memory MongoDB, which hid the problem while writing data nowhere persistent).

## API overview

| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` / `/login` | – | bcrypt + JWT |
| GET/PUT | `/api/auth/me`, `/profile` | user | profile |
| POST/PUT/DELETE | `/api/auth/addresses[/:id]` | user | address book |
| POST/GET | `/api/auth/wishlist/toggle`, `/wishlist` | user | wishlist |
| GET | `/api/products?category=&search=&sort=&minPrice=&maxPrice=` | – | list w/ filters |
| GET | `/api/products/:id` | – | detail + reviews |
| POST/PUT/DELETE | `/api/products[/:id]` | admin | CRUD (+ `image` file upload) |
| POST/DELETE | `/api/products/:id/reviews[/:reviewId]` | user | reviews |
| GET/POST/PUT/DELETE | `/api/cart`, `/items`, `/sync` | user | DB cart |
| POST | `/api/coupons/validate` | user | coupon check |
| POST | `/api/orders` | user | create (COD or online-pending) |
| GET | `/api/orders/mine`, `/api/orders/:id` | user | my orders |
| POST | `/api/payments/create-order` | user | Razorpay order (amount from DB) |
| POST | `/api/payments/verify` | user | signature verification |
| GET | `/api/orders/admin/stats`, `/admin/all` | admin | dashboard/stats |
| PUT | `/api/orders/admin/:id/status` | admin | status + payment status |
| GET/PUT | `/api/admin/customers[/:id/toggle-active]` | admin | customers |
| CRUD | `/api/admin/coupons` | admin | coupons |
| GET | `/api/admin/sales-report` | admin | revenue by category |

## Deploy

> Pushing code to GitHub does **not** by itself publish a website — the repo page always shows the code + this README. A host has to *build and serve* the app (below). AURELO is full-stack, so it needs **two** deploys: the static frontend and the Node API.

### Recommended (outside GitHub): Cloudflare Pages + Google Cloud Run

Full step-by-step in **[DEPLOY.md](DEPLOY.md)**: backend (`backend/Dockerfile`) to Cloud Run `asia-south1` with Atlas + Secret Manager env vars first, then the Vite frontend to Cloudflare Pages (`frontend/` root, build `npm run build`, output `dist`, `VITE_API_URL` = the Cloud Run URL, **no** `VITE_BASE`). Free subdomains (`*.pages.dev` / `*.run.app`) work without a custom domain.

### Frontend on GitHub Pages (visual preview, free)

The workflow in `.github/workflows/deploy-frontend.yml` builds `frontend/` and publishes it on every push to `main`:

1. On GitHub, open this repo → **Settings → Pages → Build and deployment → Source: GitHub Actions** (one-time).
2. Push to `main`; watch the **Actions** tab until “Deploy frontend to GitHub Pages” finishes.
3. Your site is live at `https://md-developer130.github.io/aurelo-mens-fashion/`. (The repo page at `github.com/md-developer130/aurelo-mens-fashion` will still show this README — that's the code view, not the website.)

**Limitation:** GitHub Pages serves static files only — it cannot run `backend/`. While `VITE_API_URL` is unset, a production build falls back to a bundled copy of the seed catalogue (`frontend/src/data/fallbackProducts.js`) for product reads, so Home/Shop/Product/Wishlist browse correctly — but accounts, checkout, orders and payments call the real API and report that the backend is not deployed yet. Deploy the backend below, set `VITE_API_URL`, and re-run the workflow: the fallback is then bypassed automatically. (If you switch the Pages source, re-run the workflow afterwards — switching alone does not redeploy.)

### Full working store (frontend + backend + database)

- **Backend:** Render / Railway / Fly.io — set env vars above (`NODE_ENV=production`, Atlas `MONGODB_URI`, real Razorpay **live** keys when ready, `CLIENT_URL=https://your-frontend…`). Start command: `npm start`. Or use the included Render Blueprint (`render.yaml` at the repo root): Render → New → Blueprint → this repo. Uploaded images live in `backend/uploads` — for a multi-instance deploy prefer S3/Cloudinary URLs pasted in the admin form (image URL field) until object storage is wired.
- **Connect frontend → backend:** set `VITE_API_URL=https://your-api.example.com` — for GitHub Pages that's repo **Settings → Secrets and variables → Actions → Variables**, then re-run the workflow; for Vercel/Netlify set it in the project’s environment variables and redeploy.
- **Frontend:** `npm run build` → deploy `frontend/dist` to Netlify/Vercel/your host, with `VITE_API_URL` pointing at the API. SPA rewrites: everything → `index.html`. (On Vercel/Netlify leave `VITE_BASE` unset — it defaults to `/`; only GitHub Pages needs the `/aurelo-mens-fashion/` base, which its workflow sets automatically.)
- **Database:** MongoDB Atlas free tier is plenty to start.

## Notes & security

- Order totals are **always recomputed on the server** from DB prices/stock; client prices are ignored.
- Product delete is a soft delete (`isActive=false`) so order history stays intact.
- Secrets live only in `.env` files (git-ignored). Never commit real Razorpay keys; use test keys until launch.
