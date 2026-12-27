# PRODUCTION_GUIDE.md — Railway Ticket Booking Platform

**Status:** Production deployment plan for approval. Based on `docs/planning/PROJECT_SPECIFICATION.md`, `docs/architecture/TECH_STACK_DECISIONS.md`, `docs/architecture/SYSTEM_ARCHITECTURE.md`, `docs/database/DATABASE_DESIGN.md`, `docs/api/API_SPECIFICATION.md`, and `docs/security/SECURITY_AND_THREAT_MODEL.md`. No deployment, secrets, or production resources have been created or modified.

## 1. Purpose, Assumptions and Approval Gates

This guide describes how the approved MVP (Next.js 16 + strict TypeScript, PostgreSQL 19, Better Auth DB sessions, simulated payments, Fly.io hosting) is deployed. It is **not** a step-by-step runbook yet: every deployment-affecting decision is still gated by the unresolved items listed in §11.

Assumptions:

- Approved stack from `TECH_STACK_DECISIONS.md` (Next.js 16, PostgreSQL 19, Better Auth, Vitest/Playwright, GitHub Actions, Fly.io).
- Architecture is the modular monolith from `SYSTEM_ARCHITECTURE.md`.
- DEMO DATA only (K4, N5); no real payments, live gateway, or real rail data (D1, D3, out of scope).
- Business-policy gates (K1–K5, C1–C9, DQ1–DQ11) remain unresolved where noted.

## 2. Hosting Topology

```mermaid
flowchart LR
  U["Users (HTTPS)"] -->|"same-origin requests"| F["Fly App (web Machines)\nNext.js 16 App Router + Route Handlers\nfly.toml: http_service, force_https=true"]
  F --> DB[("Fly.io Managed Postgres (private network)\nFly MPG cluster; apps reach it via private network")]
  F --> Logs["Fly app logs\nfly logs / Log Shipper -> external sink"]
  F --> Metrics["Fly managed Prometheus/Grafana\nplus custom metrics endpoint"]
  P[("Future payment webhook\nNOT in MVP")] -.->|signed HTTPS| F
```

- **Frontend/backend:** one Fly App, one process group (`app`) running a Docker image built from the committed `Dockerfile`; long-lived Node process (Next.js start on `0.0.0.0:3000`) because the database uses short, lock-based transactions (T1–T7) and the target is 50–100 concurrent users.
- **Database:** Fly.io Managed Postgres (PG 19) on the organization private network; the app connects only from inside the network (no public DB exposure).
- **Local development:** `compose.yaml` with PostgreSQL 19.

## 3. Environment Variables and Secret Management

Rules:

- Repository contains only `.env.example` placeholders. Never commit real secrets (AGENTS.md, Secrets Management Cheat Sheet).
- Non-sensitive configuration goes into `fly.toml` `[env]`; secrets go through `fly secrets set <APP> <KEY>=<value>` (Fly docs: env vars cannot begin with `FLY_`; secrets take precedence).
- Secrets are set out-of-band (dashboard or CLI with an access token); only a short list is allowed.

| Variable | Source | Purpose |
|---|---|---|
| `BETTER_AUTH_SECRET` | secret (`fly secrets set`) | ≥32 characters, high entropy; generate with `openssl rand -base64 32`. Better Auth refuses to start in production if unset. Rotation: `BETTER_AUTH_SECRETS` or versioned secrets (Better Auth docs) |
| `BETTER_AUTH_URL` | env (in `fly.toml` `[env]`) | Canonical app origin, e.g. `https://railway-demo.fly.dev`. Set explicitly; request inference is not recommended |
| `DATABASE_URL` | from `fly mpg attach` | App→DB connection; stored in Fly env automatically |
| `DEMO_MODE` | env | Locked to `true`; the app refuses to start if it is set to `false` (K4/N5) |
| `PAYMENT_PROVIDER` | env | `SIMULATED` (no gateway in MVP) |
| `LOG_LEVEL`, `NODE_ENV`, `PORT` | env | Standard runtime |
| `EMAIL_PROVIDER`, `EMAIL_FROM` | secrets (pending C9) | Password reset delivery (not invented; channel TBD) |
| Rate-limit values, CSP-related tuning | env (TBD after load testing) | Numeric limits are not invented here |

`BETTER_AUTH_URL` behind a proxy: do not enable `trustedProxyHeaders` unless the proxy is trusted; for a single domain, set `baseURL` explicitly (Better Auth options docs).

## 4. Build and Deployment Configuration

Committed files (proposal): `Dockerfile`, `fly.toml`, `.dockerignore`.

`fly.toml` essentials (structure follows current Fly app-config reference):

```toml
app = "railway-express-tickets"
primary_region = "iad"   # choose a region

[build]
  dockerfile = "Dockerfile"

[env]
  DEMO_MODE = "true"
  PAYMENT_PROVIDER = "SIMULATED"
  LOG_LEVEL = "info"

[http_service]
  internal_port = 3000
  force_https = true
  auto_stop_machines = true
  auto_start_machines = true
  min_machines_running = 0

  [http_service.concurrency]
    type = "requests"
    soft_limit = 200
    hard_limit = 250

[[http_service.checks]]
  grace_period = "30s"
  interval = "30s"
  method = "GET"
  timeout = "5s"
  path = "/api/health"
```

Key rules (per current Fly.io docs):

- **HTTPS:** `force_https = true` on `[http_service]` makes Fly Proxy redirect HTTP→HTTPS.
- **Deploy strategy:** default `rolling` is acceptable; use `canary` or `bluegreen` for production rollout windows (Fly deploy docs). A failed deploy is stopped if machine checks fail; service-level health checks stop routing traffic to unhealthy Machines.
- **Machine setup:** bind to `0.0.0.0:3000` (or set `internal_port` to the actual port; Fly warns if the app does not listen on the expected address).
- **Secrets:** `fly secrets set` for `BETTER_AUTH_SECRET` etc.; adding a secret triggers a new deployment.
- **Local verification before deploy:** `fly deploy --strategy canary` style flow is recommended; smoke checks (about 10 seconds after Machines start) verify the release.

## 5. Database Migrations and Backups

- **Migrations:** plain numbered SQL files in `db/migrations/` (see `PROJECT_STRUCTURE.md`). Apply on Fly MPG via a job or manually:
  - `fly mpg attach` the app to the cluster to obtain `DATABASE_URL`, then run `npm run db:migrate` from an authenticated shell (`fly mpg connect <cluster-id> -f <file>`), or run migrations from CI with the connection string injected from Fly secrets.
  - CI job runs `db:migrate:check` to detect drift before deploy.
- **Backup discipline (Fly MPG docs):**
  - Managed Postgres includes automatic backups (rolling schedule) and high availability with automatic failover; backups are kept **10 days** on the Developer plan; later plans include point-in-time restore (PITR) from the recovery window.
  - Manual backups: `fly mpg backup create`, list with `fly mpg backup list`; restore into a **new** cluster: `fly mpg restore <CLUSTER_ID> --backup-id <BACKUP_ID>` or `--pitr-time <RFC3339>`. The source cluster is left unchanged.
  - Application-level data (audit logs, bookings, payments, DEMO DATA) is also retained per configured settings (12-month proposed default pending K5); audit retention is configured through `SYSTEM_SETTINGS` and must be honored by any log shipper/export.
- **Migration policy:** forward-only, additive migrations; no destructive drops/deletes in migrations without explicit approval (AGENTS.md). Each migration is applied once, in order; a failed migration must be fixed and re-applied, never edited in place for already-deployed environments.

## 6. HTTPS, CORS and Security Headers

- **HTTPS:** Fly Proxy terminates TLS; `force_https = true` on `http_service`. HSTS is added via Next.js `headers()` config (Next.js docs list HSTS as a security header to set).
- **Security headers (set in `next.config.js` `headers()` for `/ (.*)`):**
  - `Content-Security-Policy`: start with a strict value without nonces, e.g.
    `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' blob: data:; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests`
    (Next.js docs note `'unsafe-inline'`/`'unsafe-eval'` are needed only in development; prefer the nonce-based Proxy approach from the Next.js CSP guide for production if inline Next.js scripts must be allowed.)
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
  - `X-Frame-Options: SAMEORIGIN`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=(), browsing-topics=()` (Next.js headers docs)
- **CORS:** not used. The deployment is same-origin; do not set `Access-Control-Allow-Origin` (no wildcard with credentials). If a future cross-origin frontend is approved, use an explicit origin allowlist only (OWASP CORS Security Cheat Sheet).
- **CSRF:** cookie-based sessions (Better Auth DB sessions); rely on `SameSite` cookie attributes plus `Origin`/Fetch Metadata checks for state-changing requests (OWASP CSRF Prevention Cheat Sheet; implementation detail lives in `SECURITY_AND_THREAT_MODEL.md` §7). No custom CSRF token implementation is specified in the MVP.
- **API envelope:** API responses follow `API_SPECIFICATION.md §1.1/§1.2`; internal `requestId` is returned in errors for correlation; log redaction per the security plan.
- **DEMO DATA notice:** enforced in UI (UI_UX_SPECIFICATION) and must be present on every HTML/JSON response via the envelope `meta.demoNotice`; cannot be disabled.

## 7. CI/CD and Automated Tests

- **CI (`.github/workflows/ci.yml`):** `npm ci` → `npm audit --audit-level=high` (OWASP A03) → `typecheck` → `lint` → `format:check` → unit tests (Vitest) → PostgreSQL service container + `db:migrate:check` + integration tests → concurrency tests (50–100 users, <500ms target, J8) → build → Playwright E2E + axe accessibility checks → summary report. Any failure fails the pipeline.
- **Deploy (`.github/workflows/deploy.yml`, only after green CI and explicit approval):**
  1. Run migrations against the production DB (connection from secret `DATABASE_URL`).
  2. `fly deploy --strategy <chosen strategy>` (rolling default; canary/bluegreen for rollout windows).
  3. Service health check `/api/health` must pass (2xx) before traffic; Fly smoke checks (~10s) also gate the deploy.
  4. Post-deploy smoke: `/api/health`, `/api/config/validation`, DEMO DATA banner visible, seeded search returns DEMO DATA results.
- Health check configuration (Fly docs): use `[[http_service.checks]]` with `path = "/api/health"`, `interval = "30s"`, `timeout = "5s"`, `grace_period = "30s"`; additionally define top-level `[checks]` (e.g., TCP check of the app port) for non-routing monitoring; machine checks (`[[http_service.machine_checks]]`) run during deploys for deploy-time verification.

## 8. Logging, Monitoring and Health Checks

- **Application logs:** stdout/stderr only (Fly captures app output). Log structured, redacted messages (requestId, method, path, status, latency, actor ID); never passwords, session tokens, reset tokens, idempotency keys, signature headers, or payment secrets (N4/J9; OWASP Logging Cheat Sheet).
- **CLI access:** `fly logs <app>` / live tail. Logs API: `GET /api/v1/apps/:app_name/logs` (cursor via `next_token`). Fly retains ~7 days in its search index; export durable logs via the Fly Log Shipper to an external sink (Loki, Datadog, Elastic, Honeycomb, S3) if longer retention is needed.
- **Metrics:** Fly provides managed Prometheus + Grafana (query endpoint `https://api.fly.io/prometheus/<org-slug>/`, Grafana at fly-metrics.net; ~15-day retention). Built-in metrics: proxy (`fly_edge_http_responses_count`, response time histograms), instance (`fly_instance_up`, OOM/exit codes), volume, and Postgres (`pg_`) series.
- **Custom metrics:** optional; expose a Prometheus text endpoint via `[metrics]` in `fly.toml` (`port = 9091`, `path = "/metrics"`).
- **Error monitoring:** optionally add Sentry for production error tracking (Fly monitoring docs list Sentry support); keep redaction rules applied.
- **Health endpoints (application):**
  - `GET /api/health` — public liveness: returns only `{ status: "ok" }`; no DB version, connection details, or internals.
  - `GET /api/config/validation` — public read-only config contract (includes `demoMode: true`); no secrets.
  - Internal readiness: check DB connectivity; a failing service-level HTTP check removes the Machine from routing (Fly health check docs).
- **Alerts:** set up alerting on built-in metrics via Fly's managed Grafana/Prometheus (Fly docs: Fly.io does not include built-in alerting; connect to Grafana and create rules, e.g., high 5xx rate, instance exits, OOM).

## 9. Rollback and Recovery Procedures

- **Application rollback:** use Fly deploy strategies — `rolling` (default), `canary`, or `bluegreen`. A failed deploy is stopped if machine checks fail; service-level health checks route traffic away from unhealthy Machines. To roll back, redeploy the previous release (`fly deploy -a <app> --image <previous-image>` or redeploy from the last git tag). Verify after rollback: health check, J1 search smoke, a booking hold/confirm smoke, audit logs present.
- **Database recovery:** Fly MPG restores into a **new** cluster only: `fly mpg restore <CLUSTER_ID> --backup-id <ID>` or `--pitr-time <RFC3339>`. Plan recovery: (1) restore to new cluster, (2) point `DATABASE_URL` of a new release to the restored cluster (via `fly mpg attach` again), (3) verify migrations apply cleanly (`db:migrate:check`), (4) switch the app, (5) replay DEMO DATA seed if needed (K4). Never restore over the production cluster.
- **Migrations are forward-only** (see §5); pre-deploy, confirm `db:migrate:check` passes; take a manual backup (`fly mpg backup create`) before risky migration windows (recommended).
- **Data/state recovery:** idempotency keys and unique PNRs make replay safe; booking holds expire automatically; audit logs are append-only (retention per K5 once approved).

## 10. Environment/Resource Approval Checklist

Before any actual deployment (explicit approval required):

- [ ] Fly App created in an approved organization; chosen region.
- [ ] Managed Postgres (PG 19) cluster created; app attached via `fly mpg attach`.
- [ ] Secrets set: `BETTER_AUTH_SECRET` (generated, ≥32 chars), pending C9 email provider, DB password via `DATABASE_URL`.
- [ ] `DEMO_MODE=true` and `PAYMENT_PROVIDER=SIMULATED` set; DEMO DATA labeling cannot be disabled.
- [ ] Security headers verified on responses (curl checks or E2E assertions).
- [ ] CI green; E2E/accessibility/concurrency tests recorded with results.
- [ ] Backup schedule confirmed (`fly mpg backup` list) and restore drill plan documented.
- [ ] Legal/privacy review of the production deployment (DQ11, K5) completed.

## 11. Unresolved Decisions Affecting Deployment

| ID | Impact |
|---|---|
| K4, N5 | DEMO DATA seed content, non-removable labeling during deploy/verification |
| K5, DQ11 | Audit-log retention, legal disclaimer review, log export/sink choice |
| C9 | Email provider credentials for password reset (secret, pending approval) |
| K2, C4, DQ9 | Seat release timing changes (rollback behavior reference) |
| DQ5 | Payment `UNKNOWN` outcome, if later enabled, affects webhook/deployment test scope |
| — | Concrete rate-limit numbers and CSP nonce-vs-header strategy need decision after load/security testing |
