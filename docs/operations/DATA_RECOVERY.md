# DATA_RECOVERY.md — Data Integrity and Disaster Recovery Plan

**Status:** Design plan for approval. Based on `docs/database/DATABASE_DESIGN.md`, `docs/architecture/SYSTEM_ARCHITECTURE.md` (§6 Transaction Boundaries), `docs/operations/OPERATIONS_GUIDE.md`, `docs/testing/TESTING_STRATEGY.md`, and `docs/deployment/PRODUCTION_GUIDE.md`. No databases or production resources were modified.

## 1. Purpose and Scope

This plan defines how data integrity is enforced, how to recover from backup/restore and failed operations, and which validation checks must pass after any recovery. It complements `docs/operations/OPERATIONS_GUIDE.md` (monitoring) and `docs/testing/TESTING_STRATEGY.md` (automated verification).

Non-negotiables carried over from the design docs:

- No destructive migrations or data edits without explicit approval (AGENTS.md).
- All MVP data is fictional **DEMO DATA** (N5/K4); audit logs and booking/payment data are simulation data.

## 2. Database Constraints (Integrity Backstop)

All constraints are declarative in PostgreSQL and must exist before any recovery claim.

Primary/foreign keys: UUID PKs on all entities except `SYSTEM_SETTINGS.key`; FK enforcement on all relationships; `ON DELETE RESTRICT` for railway/booking/payment history (no destructive deletes).

Unique constraints (from `DATABASE_DESIGN.md` §3):

- Better Auth: `users.email`, `sessions.token`, `staff_approvals.user_id`.
- Railway data: `stations.code`, `trains.code`, `(routes.train_id, routes.origin_station_id, routes.destination_station_id)`, `(route_stops.route_id, stop_sequence)`, `(route_stops.route_id, station_id)`, `(coaches.train_id, coach_code)`, `(fares.route_id, seat_class_id, effective_from)`.
- Inventory: `(seat_inventory.train_id, seat_date, coach_id, seat_class_id)`.
- Booking: `booking_requests.idempotency_key`, `bookings.pnr` (nullable unique), `seat_holds.booking_id`, `booking_passengers.(booking_id, passenger_sequence)`, `payments.provider_reference`, `booking_cancellations.booking_id`, `seat_releases.booking_id`.

Check constraints:

- `seat_inventory`: `capacity >= 0`, `held_count >= 0`, `confirmed_count >= 0`, `available_count >= 0`, and `held_count + confirmed_count + available_count = capacity`.
- `bookings`: `seat_count BETWEEN 1 AND <configured max>` (bound once K1/K11 approved); `hold_expires_at IS NOT NULL` while status is `HELD`.
- `seat_holds`: `seats_held > 0`, `expires_at > created_at`.
- `seat_releases`: `seats_restored > 0`.
- Railway data rows carry `is_demo = true` and this is enforced (non-removable labeling).

Validation checks (run after restore; zero rows expected):

```sql
SELECT id FROM seat_inventory
WHERE held_count + confirmed_count + available_count <> capacity;
SELECT idempotency_key FROM booking_requests
GROUP BY idempotency_key HAVING COUNT(*) > 1;
SELECT id FROM bookings WHERE pnr IS NULL AND status = 'CONFIRMED';
SELECT COUNT(*) AS expired_holds FROM seat_holds
WHERE status = 'HELD' AND expires_at <= now();
```

## 3. Transaction Boundaries

All business mutations run in short PostgreSQL transactions through the shared `withTransaction()` helper (SYSTEM_ARCHITECTURE §6). Never hold a DB lock during payment simulation or any external I/O.

| ID | Operation | Transaction scope |
|---|---|---|
| T1 | Create hold | Insert idempotency key; lock+conditional-update inventory; insert booking/passengers/hold; update counters |
| T2 | Confirm payment | Lock booking+hold+inventory; verify not expired; move held→confirmed; assign unique PNR; set booking `CONFIRMED`; record `SUCCEEDED` payment |
| T3 | Payment failure/cancellation | Update payment to `FAILED`/`CANCELLED`; release hold once (held−, available+); booking → `HOLD_RELEASED` |
| T4 | Hold expiry | Lock expired holds; set `EXPIRED`; restore counts once (idempotent cleanup) |
| T5 | Cancel confirmed booking | Separate cancellation/seat-release/refund rows; seat release unique per booking; policy check (before departure, configured cutoff) |
| T6 | Admin inventory/schedule update | Validate against active holds/confirmed counts; update with audit |
| T7 | Staff approval / role change | Update `staff_approvals` + user role atomically; audit |

Recovery rule: any constraint violation, serialization failure (retryable), or crash rolls back the whole transaction; no partial hold, booking, or payment state.

## 4. Backup and Restore

Backup facts (Fly.io Managed Postgres): automatic backups on a rolling schedule; backups kept 10 days on the Developer plan; PITR available on later plans from the recovery window.

Procedures:

1. **Verify backups exist:** `fly mpg backup list`.
2. **Manual backup before risky migration windows:** `fly mpg backup create`.
3. **Restore to a new cluster (never over production):**
   - `fly mpg restore <CLUSTER_ID> --backup-id <BACKUP_ID>` or `--pitr-time <RFC3339>`.
   - Then point the app at the restored cluster via `fly mpg attach` (new connection string) and re-apply any new migrations with `npm run db:migrate`.
4. **Post-restore validation:** run the constraint/reconciliation checks in §2 and §5 (see §6); all must return zero violations.

## 5. Booking/Payment Reconciliation Checks

Run after restore and on a schedule; zero-violation expected:

1. **Inventory capacity:** `SELECT ... FROM seat_inventory WHERE held_count + confirmed_count + available_count <> capacity;` → no rows.
2. **Idempotency:** `SELECT idempotency_key, COUNT(*) FROM booking_requests GROUP BY idempotency_key HAVING COUNT(*) > 1;` → no rows.
3. **PNR integrity:** `SELECT pnr FROM bookings WHERE pnr IS NULL AND status = 'CONFIRMED';` → no rows.
4. **Payment/booking consistency:** for each booking: at most one `SUCCEEDED` payment; `CONFIRMED` bookings have a PNR and one succeeded payment; `HELD`/`HOLD_RELEASED` bookings have no PNR.
5. **Cancellation/seat release/refund (N3):** separate status fields present; `seat_releases` unique per booking; restored seat counts equal released counts for cancelled bookings.
6. **Hold expiry convergence:** `SELECT COUNT(*) FROM seat_holds WHERE status='HELD' AND expires_at <= now();` → 0 after cleanup.

## 6. Failed Operation Recovery

Failure scenarios and recovery:

| Failure | Recovery |
|---|---|
| Constraint violation / serialization failure / crash mid-transaction | Transaction rolls back; no partial state. Retry with the same idempotency key (for bookings/payments) reproduces a safe result or a documented conflict (e.g., `409 IDEMPOTENCY_PAYLOAD_MISMATCH`, `409 INSUFFICIENT_AVAILABILITY`) |
| Lost HTTP response after `201 HELD` | Retry with same `Idempotency-Key` → stored hold returned; no duplicate |
| Lost HTTP response after payment success | Retry with same payment `Idempotency-Key` → stored confirmation/PNR; no double PNR |
| Hold expired while payment pending | Payment confirm rejected (`409 HOLD_EXPIRED`); hold released by T4; booking non-payable |
| Cleanup job failure/skip | Lazy expiry on inventory read/write still releases seats; cleanup is idempotent |
| Restore performed but app not repointed | Re-attach DB, re-apply migrations (`db:migrate:check`), re-run §5 validation; DEMO DATA seed re-applied only if required (K4) |

## 7. Data Retention

- Audit logs: configurable retention; 12-month is a proposed default pending K5 and legal verification (N4).
- Deletion/anonymization workflows are documented as configurable only (K5/DQ11); not implemented until approved.
- Booking/payment data retention follows the configurable business rules pending C4/K11.

## 8. Migration Rollback

Migrations are **forward-only**:

- Never edit an already-applied migration.
- Destructive changes require explicit approval (AGENTS.md).
- Recovery from a bad migration uses backup restore to a new cluster (see §4), not in-place rollback.
- CI runs `db:migrate:check` to detect drift before deploy.

## 9. Validation Checklist (post-restore and post-migration)

Run after any restore or migration application; all must pass:

1. `db:migrate:check` — no pending migrations.
2. Constraint/reconciliation queries in §2 and §5 return zero violation rows.
3. Health check `GET /api/health` returns `{status:"ok"}`.
4. Seed search (J1) returns DEMO DATA results; DEMO DATA notice present.
5. A smoke booking hold/confirm/cancel cycle works (J3/J5 subset).
6. Audit log contains expected rows for the smoke actions (J9).
