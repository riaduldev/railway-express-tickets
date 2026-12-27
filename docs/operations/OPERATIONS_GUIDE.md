# OPERATIONS_GUIDE.md — Railway Ticket Booking Platform

**Status:** Operations plan for approval. Based on `docs/planning/PROJECT_SPECIFICATION.md`, `docs/architecture/SYSTEM_ARCHITECTURE.md`, `docs/database/DATABASE_DESIGN.md`, `docs/security/SECURITY_AND_THREAT_MODEL.md`, and `docs/deployment/PRODUCTION_GUIDE.md`. No production systems were modified to create this document.

Scope notes:

- The MVP uses **simulated payments**; there is no real gateway, so **webhook handling is not active in MVP** (D3). The failed-webhook recovery procedure is defined for the future, approved provider integration only (see §4).
- All operations assume the approved deployment on Fly.io: Fly App (Next.js/Docker) + Fly.io Managed Postgres (PG 19), per `PRODUCTION_GUIDE.md`.

## 1. Monitoring Scope and Surfaces

| Surface | Tool (Fly.io) | Data |
|---|---|---|
| App metrics | Fly managed Prometheus + Grafana (query endpoint `https://api.fly.io/prometheus/<org-slug>/`) | Built-in Fly metrics: `fly_edge_http_responses_count`, `fly_edge_http_response_time_seconds` (histogram), `fly_app_concurrency`, `fly_instance_up`, `fly_instance_exit_code`, `fly_instance_exit_oom` |
| Custom app metrics | Optional Prometheus text endpoint via `[metrics]` in `fly.toml` (`port`, `path`) | Application-specific counters (see §2) |
| Logs | `fly logs <app>`, Live tail; Logs API (`GET /api/v1/apps/:app_name/logs`, cursor via `next_token`); export to external sink (Loki, Datadog, Elastic, Honeycomb, S3) via Fly Log Shipper |
| Health | `GET /api/health` (public liveness, no internals); `GET /api/config/validation` (public config); Fly HTTP service checks (path `/api/health`, 2xx only) and top-level `[checks]` |
| Deploy | `fly deploy` smoke checks (~10 s) and service health checks; machine checks for deploy-time verification |

Alerts are set up in Fly's managed Grafana against the Fly Prometheus endpoint; Fly does not include built-in alerting (Fly docs). Alerting channel (email/Slack/PagerDuty) is TBD operational decision.

## 2. Important Metrics

Metric definitions below are proposal semantics; exact PromQL is TBD. Thresholds marked **TBD** are deliberately not invented.

| Metric | Type | Definition / formula | Alert criteria |
|---|---|---|---|
| `fly_edge_http_responses_count{status}` | Counter | HTTP requests by Fly edge, by status | p95 5xx or sudden spike of 5xx (threshold TBD) |
| `fly_edge_http_response_time_seconds` | Histogram | Edge response time | p95 > 500 ms (D7 target for normal API; threshold TBD) |
| `fly_instance_up` | Gauge | 1 if VM reports healthy | any 0 → instance down |
| `fly_instance_exit_code` | Gauge | Exit code of main process | non-zero on a sustained basis |
| `fly_instance_exit_oom` | Gauge | 1 if VM killed for OOM | any 1 → immediate alert, capacity/resolution needed |
| `fly_app_concurrency` | Gauge | Concurrent requests handled | sustained > hard limit from `fly.toml` (`hard_limit`) |
| `app.hold_active`, `app.hold_expired_pending` | Counters | Active `HELD` bookings vs. expired holds awaiting cleanup | capacity drift alerts (see §2.1) |
| `app.booking_created`, `app.booking_confirmed`, `app.booking_cancelled`, `app.payment_success/failed/cancelled`, `app.refund_processed` | Counters | State transitions per `DATABASE_DESIGN.md` | zero expected transitions → alert (business anomaly) |
| DB availability | — | Fly MPG high-availability primary/replica health | replica failback or unreachable DB |
| `app.api_p95_latency` | Gauge (custom) | p95 of `/api/*` response time (excluding static assets) | > 500 ms (D7 target; threshold TBD) |

### Inventory and consistency checks (database)

Run after each migration and as a scheduled job (threshold TBD):

- `SELECT ... FROM seat_inventory WHERE held_count + confirmed_count + available_count <> capacity;` → must return zero rows (DB `CHECK` constraint should guarantee this; treat any violation as critical).
- `SELECT idempotency_key, COUNT(*) FROM booking_requests GROUP BY idempotency_key HAVING COUNT(*) > 1;` → zero rows.
- `SELECT pnr FROM bookings WHERE pnr IS NULL AND status = 'CONFIRMED';` → zero rows.
- Holds: `SELECT COUNT(*) FROM seat_holds WHERE status = 'HELD' AND expires_at <= now();` — expected to converge to zero after cleanup; sustained non-zero is an expiry-cleanup bug.

## 3. Booking and Payment Reconciliation

In MVP, payments are simulated (`outcome: SUCCESS | FAILURE | CANCELLED`) with no external money movement; reconciliation means cross-checking DB state against the simulation records and invariants.

Reconciliation checks (run on a schedule and after any anomaly; thresholds TBD):

1. **Booking ↔ inventory consistency:** for every `(train_id, travel_date, coach_id, seat_class_id)` inventory row: `available = capacity - held - confirmed`; holds' `seats_held` sum per inventory id equals `held_count`; confirmed bookings' seat counts equal `confirmed_count`.
2. **Idempotency:** `booking_requests.idempotency_key` unique; a key maps to at most one booking; replays did not create duplicates (N1).
3. **Payment ↔ booking state:** for each booking: at most one `SUCCEEDED` payment (partial unique index), `CONFIRMED` bookings have a PNR and one succeeded payment, `HELD`/`HOLD_RELEASED` bookings have no PNR (D3/C3).
4. **Cancellation ↔ seat release ↔ refund (N3):** separate `cancellation_status`, `seat_release_status`, `refund_status`; `seat_releases` unique per booking; restored seat counts equal released counts for cancelled bookings.
5. **Audit completeness:** every admin mutation and role/approval change has an `audit_logs` row; audit metadata contains no secrets.

Reconciliation method: SQL queries (see §2 inventory checks) plus periodic reports comparing the above counts; any mismatch triggers an incident (see §6 priorities).

## 4. Failed Webhook Recovery (Future Live Gateway Only)

There is no webhook endpoint in MVP (D3: simulated payments only). If a live provider is approved later, the procedure is:

1. **Receive with verification** (OWASP Webhook Security Cheat Sheet): verify signature (HMAC), check timestamp freshness, dedupe by event ID, process asynchronously, return `200` only after durable processing.
2. **Dead-letter and retry:** a failing or dropped delivery is retried by the provider (e.g., Stripe retries up to 3 days with exponential backoff); our endpoint must be idempotent (processed-event record) so retries do not duplicate side effects.
3. **Monitoring:** alert on signature failures (probing) and on failures of processed deliveries (5xx/4xx bursts) — see §1 alerting.
4. **Recovery runbook (manual, when live):**
   - Check `fly logs` for the webhook endpoint; inspect the provider's dashboard for failed deliveries and event IDs.
   - Inspect the dead-letter/processed-event store for the failing event ID.
   - Re-fetch current state from the provider API before re-processing; verify booking/payment state matches; re-apply only missing idempotent effects (never duplicate a confirmed booking/PNR or restored seats).
   - Verify signature-secret rotation state (old secret revoked) before investigating missing events.

## 5. Backup Verification

- **Managed Postgres backups (Fly MPG):** verify automatic backups exist via `fly mpg backup list`; manually create a backup (`fly mpg backup create`) before risky migration windows.
- **Restore verification (scheduled and after major changes):** restore a backup (or PITR point) into a **new** cluster using `fly mpg restore <CLUSTER_ID> --backup-id <ID>` or `--pitr-time <RFC3339>`; then verify: all tables present, constraint checks (§2.1) pass, DEMO DATA seed present if required (K4), app connects using the restored `DATABASE_URL`.
- **Application-level data** (bookings, payments, audit logs) is retained per configured settings (12-month proposed default pending K5); audit logs are append-only and never manually edited. Back up/restore any external log sink by exporting logs (Log Shipper) and verifying a sample of records.
- **Restore test cadence:** at least once per quarter, and after any migration that touches booking/payment/audit tables.

## 6. Incident Response

Priorities (definition; numeric thresholds TBD):

| Priority | Name | Trigger | Initial response |
|---|---|---|---|
| SEV1 | Critical | Data loss, booking/payment/PNR invariant broken, DEMO DATA labeling removed, all Machines down, DB unreachable | Page immediately (SEV1 on-call); stop affected traffic; rollback if needed; preserve logs/audit |
| SEV2 | High | Search/availability failing for all users, payment state inconsistency, duplicate restoration suspected, high 5xx rate | Within 1 hour: acknowledge; mitigate (e.g., disable search route if harmless), investigate, communicate status |
| SEV3 | Medium | Single user flow broken, one booking failed, non-critical metric degradation, cosmetic accessibility failure | Within 1 business day: triage, fix, document |

Incident run (short version):

1. Detect (alerts, `fly logs`, health check failure) → declare priority per table.
2. Contain: for SEV1 rollback to last good release or restore DB to new cluster; do not modify data manually.
3. Investigate using `fly logs`, Grafana metrics, and database queries; correlate with audit logs.
4. Resolve and verify with smoke tests (J1 search, J3 booking flow) and reconciliation checks (§3).
5. Document: timeline, root cause, actions, metric thresholds needed, and update runbooks. Follow security log redaction rules.

## 7. Security Updates

- **Dependencies (OWASP A03):** CI runs `npm audit --audit-level=high`; any high/critical finding must block merge; fix via lockfile update; rerun tests.
- **Runtime/framework updates:** Next.js 16.5.x LTS line with December 2026 security releases; pin version and apply security patches promptly (see `TECH_STACK_DECISIONS.md` source base).
- **Posture change / secret rotation:** rotate `BETTER_AUTH_SECRET` via `BETTER_AUTH_SECRETS` versioned secrets (non-destructive rotation); treat compromised secrets immediately (revoke/replace) per Secrets Management Cheat Sheet.
- **Configuration changes:** security headers (CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy) verified by E2E header assertions; changing them requires re-run of security tests.
- **Access:** least privilege for Fly tokens (org/org-scoped tokens for metrics; app token for deploy); secrets via Fly secrets only.

## 8. Performance Monitoring

Track against D7: 100–500 simulated users, 50–100 concurrent, normal API <500 ms.

Metrics to watch (thresholds TBD):

- p95/p99 of `/api/*` response time (custom metric from §2).
- `fly_app_concurrency` vs. hard limit in `fly.toml`.
- Hold expiry backlog: `app.hold_expired_pending` converging to zero (cleanup job must run; if growing, alert).
- Inventory capacity invariants (zero drift, see §2.1).
- DB: Fly MPG metrics (CPU/memory, replica failover) and connection pool saturation (all plans except Developer include PgBouncer connection pooling; Basic and up).
- Concurrent booking tests (J8) results stored as evidence; re-run after topology/scale changes.

## 9. Logging and Alerting Rules

Log record fields (allowed): `requestId`, timestamp, level, app/instance, method, path, status, latency, actor ID, event ID/type for webhooks (future), correlation IDs.

Never log: passwords, password reset tokens, session tokens, `Idempotency-Key` values, signature headers, payment secrets, full request bodies, SQL. Violations are detected by redaction unit tests (see `TESTING_STRATEGY.md`).

Alerting rules (proposed, thresholds TBD):

- SEV1/SEV2 triggers from §6 + §2 metrics (instance down, OOM, DB unreachable, invariant violation, DEMO label missing, sustained 5xx).
- Log volume anomaly (sudden spike in 5xx) — investigate.
- Backup restore test results due (quarterly).
- Security: `npm audit` high/critical in CI (blocks merge).

## 10. Operational Runbook Quick Reference

| Action | Command / method |
|---|---|
| View app logs | `fly logs <app>` |
| Tail logs | live tail via dashboard/CLI |
| App metrics query | Prometheus endpoint with `Authorization: Bearer <token>` or `fly apps metrics query` |
| DB backup list | `fly mpg backup list` |
| Create DB backup | `fly mpg backup create <cluster-id>` |
| Restore DB to new cluster | `fly mpg restore <cluster-id> --backup-id <id>` (or `--pitr-time`) |
| Apply migrations | `npm run db:migrate` (with `DATABASE_URL`) or `fly mpg connect <cluster-id> -f <file>` |
| Check app health | `curl https://<app>.fly.dev/api/health` (expect 200, `{ status: "ok" }`) |
| Check deploy | `fly status <app>`; `fly checks list` |
| Scale app | `fly scale count <n>` (respect concurrency limits in `fly.toml`) |

## 11. Open Items

| ID | Impact on operations |
|---|---|
| K5 | Audit-log retention and legal deletion/anonymization workflow (logs export target) |
| DQ11 | Legal/privacy requirements for production deployment and log retention |
| K2, C4, DQ9 | Seat release timing changes (rollback/reconciliation checks) |
| C9 | Email delivery for password reset (secret rotation of email provider) |
| — | Concrete metric thresholds and alert routing channel are TBD until load/security testing (§2) |
