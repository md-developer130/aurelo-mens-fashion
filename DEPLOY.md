# Deploy outside GitHub: Cloudflare Pages + Google Cloud Run

Production architecture (the GitHub Pages workflow remains as a free preview only):

```
Browser
  └─ Frontend ── Cloudflare Pages (static Vite build, *.pages.dev, HTTPS)
       └─ calls VITE_API_URL ── Backend ── Google Cloud Run (Docker, asia-south1 Mumbai)
                                    └─ Database ── MongoDB Atlas (free tier, persistent)

React SPA                backend/Dockerfile          mongodb+srv://…
frontend/  ──build──►    PORT env (Cloud Run: 8080)   seeded once via AUTO_SEED
```

Deploy **backend first** (so you have its URL), then frontend, then confirm the
frontend origin on the backend. Total expected cost at low traffic: ₹0
(Cloudflare Pages free, Cloud Run request-based with scale-to-zero, Atlas free
512 MB). Set a billing alert in Google Cloud Console → Billing → Budgets &
alerts (e.g. ₹500/month) so you are notified if usage ever spikes.

> Secrets rule: values from `backend/.env` are pasted **only** into your
> Google Cloud console/terminal. Never commit them, never paste them in chat.

---

## 0. Decide names first

- Cloudflare Pages project name: `aurelo-mens-fashion` → frontend URL
  `https://aurelo-mens-fashion.pages.dev` (if taken, use the URL Cloudflare
  assigns in Step 3 and fix `CLIENT_URL` in Step 4).
- Cloud Run service name: `aurelo-api`, region `asia-south1` (Mumbai).

## 1. MongoDB Atlas — allow Cloud Run to connect

Your existing Atlas cluster + the `MONGODB_URI` from local `backend/.env`
are reused. One change is required: Cloud Run’s egress IPs are dynamic, so in
Atlas → **Network Access → Add IP Address → `0.0.0.0/0`** (demo mode; use a
strong DB password). Hardening later: Serverless VPC connector with a fixed
NAT IP allowlist.

## 2. Backend → Google Cloud Run

Easiest terminal: [Google Cloud Shell](https://shell.cloud.google.com)
(no local SDK install needed). All commands below run there or in any
terminal with `gcloud` logged in (`gcloud auth login`).

```bash
git clone https://github.com/md-developer130/aurelo-mens-fashion.git
cd aurelo-mens-fashion

gcloud config set project <YOUR_PROJECT_ID>
gcloud services enable run.googleapis.com cloudbuild.googleapis.com \
  artifactregistry.googleapis.com secretmanager.googleapis.com

# --- Secrets (values come from YOUR local backend/.env; paste only here) ---
printf %s '<paste MONGODB_URI>'        | gcloud secrets create aurelo-mongodb-uri    --data-file=- --replication-policy=automatic
printf %s '<paste SEED_ADMIN_EMAIL>'   | gcloud secrets create aurelo-seed-admin-email    --data-file=- --replication-policy=automatic
printf %s '<paste SEED_ADMIN_PASSWORD>'| gcloud secrets create aurelo-seed-admin-password --data-file=- --replication-policy=automatic
printf %s '<paste SEED_CUSTOMER_EMAIL>'   | gcloud secrets create aurelo-seed-customer-email    --data-file=- --replication-policy=automatic
printf %s '<paste SEED_CUSTOMER_PASSWORD>'| gcloud secrets create aurelo-seed-customer-password --data-file=- --replication-policy=automatic
# JWT_SECRET: generate a fresh production one instead of reusing dev:
printf %s "$(openssl rand -hex 32)"    | gcloud secrets create aurelo-jwt-secret --data-file=- --replication-policy=automatic
# Optional Razorpay test keys (skip both if you only want COD for now):
printf %s '<paste RAZORPAY_KEY_ID>'     | gcloud secrets create aurelo-razorpay-key-id     --data-file=- --replication-policy=automatic
printf %s '<paste RAZORPAY_KEY_SECRET>' | gcloud secrets create aurelo-razorpay-key-secret --data-file=- --replication-policy=automatic
```

Deploy (builds `backend/Dockerfile`, port comes from Cloud Run’s `PORT`):

```bash
gcloud run deploy aurelo-api \
  --source backend \
  --region asia-south1 --platform managed \
  --allow-unauthenticated \
  --memory 512Mi --cpu 1 --min-instances 0 --max-instances 3 \
  --set-env-vars NODE_ENV=production,AUTO_SEED=true,CLIENT_URL=https://aurelo-mens-fashion.pages.dev \
  --set-secrets MONGODB_URI=aurelo-mongodb-uri:latest,JWT_SECRET=aurelo-jwt-secret:latest,\
SEED_ADMIN_EMAIL=aurelo-seed-admin-email:latest,SEED_ADMIN_PASSWORD=aurelo-seed-admin-password:latest,\
SEED_CUSTOMER_EMAIL=aurelo-seed-customer-email:latest,SEED_CUSTOMER_PASSWORD=aurelo-seed-customer-password:latest,\
RAZORPAY_KEY_ID=aurelo-razorpay-key-id:latest,RAZORPAY_KEY_SECRET=aurelo-razorpay-key-secret:latest

# Your backend URL (looks like https://aurelo-api-xxxx-as.a.run.app):
gcloud run services describe aurelo-api --region asia-south1 --format='value(status.url)'

# Verify (first hit may take ~30s while the instance + Atlas wake):
curl https://<BACKEND_URL>/api/health
# → {"status":"ok","brand":"AURELO",...}
curl "https://<BACKEND_URL>/api/products?limit=2"
# → products array (AUTO_SEED seeded the empty Atlas DB on first boot)
```

If you skipped the Razorpay secrets, remove those two entries from
`--set-secrets`; online payments then report “not configured” and COD works.

## 3. Frontend → Cloudflare Pages

Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git**
→ select `aurelo-mens-fashion`, with exactly:

| Setting | Value |
|---|---|
| Framework preset | Vite |
| Root directory | `frontend` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Environment variables (Production) | `VITE_API_URL=<BACKEND_URL from Step 2>` |
| `VITE_BASE` | **do not set** (root domain ⇒ `/`; only GitHub Pages needs it) |

Deploy. SPA deep-links/refreshes are handled by `frontend/public/_redirects`
(`/* → /index.html 200`), which Vite copies into `dist/`.

## 4. Point the backend at the real frontend URL

If Cloudflare assigned a different `*.pages.dev` host than Step 2 assumed:

```bash
gcloud run services update aurelo-api --region asia-south1 \
  --update-env-vars CLIENT_URL=https://<your-project>.pages.dev
```

`CLIENT_URL` must be the exact origin (scheme + host, no trailing slash).

## 5. Verify end-to-end (browser)

1. Open `https://<your-project>.pages.dev` — products come from Cloud Run
   (DevTools → Network shows `…a.run.app/api/products` returning 200).
2. Shop filters/search/sort, product detail, add-to-bag (guest cart is local).
3. Login with the seed customer from your local `.env`
   (`SEED_CUSTOMER_EMAIL` / `SEED_CUSTOMER_PASSWORD`), place a COD test order.
4. Admin at `/admin` with the seed admin account.

## Updating later

- Frontend: every push to `main` auto-rebuilds on Cloudflare Pages.
- Backend: re-run the Step 2 `gcloud run deploy aurelo-api --source backend …`
  command (env vars/secrets persist), or enable Cloud Run continuous
  deployment from GitHub in the service dashboard after the manual deploy works.

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| Products still show the bundled preview / “backend not deployed” | `VITE_API_URL` was not set **at build time** (it is compiled in). Set it in Cloudflare Pages env and redeploy the frontend. |
| Browser console: CORS error | `CLIENT_URL` on Cloud Run ≠ exact Pages origin. Fix per Step 4. |
| `MONGODB_URI is required in production` in Cloud Run logs | Secret missing/not mounted — check `--set-secrets` names and Secret Manager versions. |
| Atlas connect timeouts in logs | Atlas → Network Access must allow `0.0.0.0/0` for Cloud Run (Step 1). |
| First page load is slow (~30s) | Scale-to-zero cold start + Atlas wake. Normal on free tiers; `--min-instances 1` removes it at small always-on cost. |
| Uploaded admin images disappear after restart | Cloud Run disk is ephemeral. Paste image **URLs** in admin (Unsplash etc.) until uploads move to Cloudflare R2/S3. |
| Razorpay “not configured” at checkout | Optional secrets skipped, or test keys invalid — COD path is unaffected. |

The same `backend/Dockerfile` also runs unchanged on an Oracle Cloud VM or
any paid VPS with Docker (`docker build -t aurelo-api backend`, env file +
reverse proxy for HTTPS) if you ever move off Cloud Run.
