# MINDORA Production Deployment & Infrastructure Guide (Phase I)

## 1. Target Topology & Custom Domains (I.3)

| Service | Host / Platform | Target Domain | Health / Entry |
|---|---|---|---|
| **FastAPI Backend** | Render (`render.yaml`) | `api.mindora.dev` (fallback `mindora-w3jv.onrender.com`) | `/api/v1/health/ready` |
| **PostgreSQL + pgvector** | Render Managed Postgres / Neon | Internal private URL | `pgvector` extension enabled |
| **Redis Cache / Rate-limit** | Render Redis / Upstash | Internal TLS URL (`rediss://...`) | Checked by `/health/ready` |
| **Public Site** | Vercel (`mindora/site/vercel.json`) | `mindora.dev`, `www.mindora.dev` | `/` |
| **Admin Portal** | Vercel (`mindora/admin/vercel.json`) | `admin.mindora.dev` | `/dashboard` |
| **Object Storage** | Cloudflare R2 (`S3_*` vars) | `cdn.mindora.dev` | Buckets: `mindora-documents`, `mindora-avatars`, `mindora-temp` |

### DNS Records Checklist (Cloudflare DNS)
- `A` / `CNAME` `@` (`mindora.dev`) → `cname.vercel-dns.com` (Vercel Public Site)
- `CNAME` `www` (`www.mindora.dev`) → `cname.vercel-dns.com`
- `CNAME` `admin` (`admin.mindora.dev`) → `cname.vercel-dns.com` (Vercel Admin Portal)
- `CNAME` `api` (`api.mindora.dev`) → `<your-service>.onrender.com` (Render FastAPI)
- `CNAME` `cdn` (`cdn.mindora.dev`) → Cloudflare R2 Public Bucket custom domain

---

## 2. Backend Deployment — Render (`mindora/backend/python_api/render.yaml`) (I.1)
1. Provision Managed PostgreSQL 15+ and run `CREATE EXTENSION IF NOT EXISTS vector;`.
2. Provision Redis instance.
3. Connect repository in Render Blueprint (`mindora/backend/python_api/render.yaml`):
   - **Build**: `pip install poetry && poetry config virtualenvs.create false && poetry install --only main --no-interaction && alembic upgrade head && python -m scripts.seed_plans`
   - **Start**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT --workers 1`
   - **Health Check**: `/api/v1/health` (and `/api/v1/health/ready` for DB+Redis readiness).
4. Set all secrets (`sync: false`) from `mindora/backend/python_api/.env.example`:
   `JWT_SECRET_KEY`, `DATABASE_URL`, `DATABASE_URL_SYNC`, `REDIS_URL`, `GEMINI_API_KEY`, `FLUTTERWAVE_SECRET_KEY`, `FLUTTERWAVE_WEBHOOK_HASH`, `SMTP_USER` / `RESEND_API_KEY`, `S3_*`, `SENTRY_DSN`.

---

## 3. Frontend Deployments — Vercel (`mindora/admin` & `mindora/site`) (I.2)
- **Public Site (`mindora/site`)**:
  - Framework Preset: Vite, Root Directory: `mindora/site`, Build: `npm run build`, Output: `dist`.
  - Env vars (`mindora/site/.env.example`): `VITE_API_BASE_URL=https://api.mindora.dev/api/v1`, optional `VITE_PLAUSIBLE_DOMAIN`, `VITE_GA_ID`.
- **Admin Portal (`mindora/admin`)**:
  - Framework Preset: Vite, Root Directory: `mindora/admin`, Build: `VITE_BASE_PATH=/ npm run build`, Output: `dist`.
  - Env vars (`mindora/admin/.env.example`): `VITE_API_BASE_URL=https://api.mindora.dev/api/v1`, `VITE_BASE_PATH=/`.

---

## 4. Cloudflare R2 Storage CORS Policy (I.3)
Apply on `mindora-documents`, `mindora-avatars`, and `mindora-temp`:
```json
[
  {
    "AllowedOrigins": ["https://mindora.dev", "https://admin.mindora.dev"],
    "AllowedMethods": ["GET", "PUT", "POST", "HEAD"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

## 5. External Provisioning Status (I.5)
Live deployment to production domains remains **`BLOQUÉ PAR : comptes et secrets de production externes (Render, Vercel, Cloudflare R2, domaine DNS, Sentry, Gemini API key, Firebase FCM, Flutterwave prod, Resend/SMTP prod)`**.
