# MINDORA Production Monitoring, Alerting & Backup Runbook (Phase I.4)

## 1. Error Tracking (Sentry)
- **Backend Hook**: `app/core/config.py` (`SENTRY_DSN`) + `app/main.py` initializes `sentry_sdk.init(dsn=..., environment=settings.APP_ENV, traces_sample_rate=0.1)` during FastAPI lifespan startup whenever `SENTRY_DSN` is configured.
- **Activation**: Install `sentry-sdk[fastapi]` in production image and set `SENTRY_DSN` on Render (`BLOQUÉ PAR : compte/DSN Sentry`).
- **Alerts**: Alert on > 5 unhandled HTTP 5xx exceptions within 5 minutes or elevated p95 latency > 2000 ms.

## 2. Uptime & Readiness Probes (UptimeRobot / Better Stack)
- **API Liveness**: `GET https://api.mindora.dev/api/v1/health` (interval: 60s, expected HTTP 200).
- **API Readiness (DB + Redis)**: `GET https://api.mindora.dev/api/v1/health/ready` (interval: 5m, expects `{"status":"ready","checks":{"database":true,"redis":true}}`).
- **Public Site**: `GET https://mindora.dev/` (HTTP 200).
- **Admin Portal**: `GET https://admin.mindora.dev/` (HTTP 200).
- *(Setup `BLOQUÉ PAR : compte UptimeRobot / Better Stack`)*

## 3. PostgreSQL Backup & Restore Strategy
- **Automated Snapshots**: Enable Render/Neon daily automated backups (min. 7-day retention on starter, 30-day on paid).
- **Manual Logical Backup**:
  ```bash
  pg_dump "$DATABASE_URL_SYNC" --format=custom --no-owner --file="mindora_$(date +%F).dump"
  ```
- **Verified Restore Drill**:
  ```bash
  pg_restore --dbname="$STAGING_DATABASE_URL_SYNC" --clean --if-exists mindora_YYYY-MM-DD.dump
  ```

## 4. Cloudflare R2 Backup & Lifecycle
- Enable Object Versioning on `mindora-documents` (official approved papers & user notes).
- Configure lifecycle expiration (24h auto-purge) on `mindora-temp` upload staging bucket.

## 5. Incident Response Checklist
1. Check `GET /api/v1/health/ready` to isolate PostgreSQL vs Redis vs API worker failure.
2. Inspect structured JSON logs (`X-Request-ID` correlated across `RequestIDMiddleware`).
3. If an external AI/SMTP/Payment dependency degrades, enable Admin Maintenance banner (`POST /api/v1/admin/settings/maintenance`) or disable affected feature flag (`PUT /api/v1/admin/settings/feature-flags/{key}`) with zero redeploy.
