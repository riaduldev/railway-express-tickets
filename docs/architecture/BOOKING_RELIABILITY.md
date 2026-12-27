# BOOKING_RELIABILITY.md — Booking and Payment Reliability

**Status:** Design review for approval. Based on `docs/database/DATABASE_DESIGN.md`, `docs/architecture/SYSTEM_ARCHITECTURE.md` (§6 Transaction Boundaries), `docs/api/API_SPECIFICATION.md`, `docs/security/SECURITY_AND_THREAT_MODEL.md`, and `docs/testing/TESTING_STRATEGY.md`. No application code written. This is a design-level verification of the documented mechanisms; the MVP uses simulated payments only (D3), so webhook handling is specified for the future live provider only (see §5).

## 1. Purpose and Scope

This document verifies that the approved design guarantees, for booking holds, confirmation, failure recovery, cancellation, and seat restoration:

- No over-allocation (capacity never exceeded).
- No duplicate bookings (idempotency-key control, N1).
- No duplicate seat restoration or double refunds (N3).
- Payment/booking state consistency (confirm only on successful payment; PNR only after confirmation).
- Deterministic recovery from crashes, expiry, and replay.

Out of scope: official railway disruption handling (DQ3), ticket modification, MFA, and any real payment gateway (D3).

## 2. Invariants (I1–I6)

| ID | Invariant | Enforced by |
|---|---|---|
| I1 | At most one booking per `booking_requests.idempotency_key` | `UNIQUE` constraint on `booking_requests.idempotency_key` (N1) |
| I2 | `available_count + held_count + confirmed_count = capacity` for every `seat_inventory` row | `CHECK` constraint in `DATABASE_DESIGN.md` §3 |
| I3 | At most one `SUCCEEDED` payment per booking | Partial unique index on `payments(booking_id) WHERE status = 'SUCCEEDED'` (pending DQ5) |
| I4 | A `pnr` is unique and is issued only on `CONFIRMED` bookings | `UNIQUE` on `bookings.pnr` (nullable before confirmation) and state transition rules |
| I5 | A seat release/restoration happens at most once per booking | Unique constraint on `seat_releases.booking_id` (N3) |
| I6 | A `seat_holds` row transitions `HELD → CONVERTED | RELEASED | EXPIRED` exactly once | Status transitions guarded on `seat_holds.status`; release guarded on status (T3/T4/T5) |

## 3. Operation Mechanisms

### T1 — Create hold (booking request)

Order of operations (from `SYSTEM_ARCHITECTURE.md` §6 T1):

1. Parse/validate input using the shared config (max passengers, booking window, passenger name/age/gender rules).
2. Insert `booking_requests` with the unique `idempotency_key` first, so concurrent replays of the same key collide here.
3. Lock the `seat_inventory` row(s) with `SELECT ... FOR UPDATE` and perform an actual conditional update: `UPDATE seat_inventory SET available_count = available_count - :qty WHERE id = :id AND available_count >= :qty`. If no row updates, abort with `409 INSUFFICIENT_AVAILABILITY`.
4. Create `bookings` (status `HELD`), `booking_passengers`, and `seat_holds` (`status = 'HELD'`, `expires_at = now + holdDurationMinutes`).
5. Decrement `available_count`, increment `held_count`, write an audit row.

All inside one short transaction; never hold the lock during payment simulation or external I/O.

### T2 — Confirm payment (success)

1. Lock the `bookings` row and its `seat_holds`; verify the hold has not expired (`expires_at > now()`).
2. Move `held_count -= qty`, `confirmed_count += qty` on the inventory row.
3. Assign a unique `pnr` (I4) and set `bookings.status = 'CONFIRMED'`; record the `SUCCEEDED` payment (I3).

### T3 — Payment failure or cancellation (pre-confirmation)

1. Mark the payment `FAILED` or `CANCELLED` (outcome `FAILURE` or `CANCELLED`).
2. Release the hold exactly once: `held_count -= qty`, `available_count += qty`, set the hold status to `RELEASED`.
3. Set the booking status to `HOLD_RELEASED`. No PNR is issued.

### T4 — Hold expiry

1. On any inventory read/write and by a periodic cleanup job, find `seat_holds` with `status = 'HELD'` and `expires_at <= now()`.
2. Lock each such hold row, transition it to `EXPIRED`, restore `available_count += seats_held` and `held_count -= seats_held`, exactly once (idempotent cleanup).
3. Replay of the same `Idempotency-Key` after expiry returns `409 HOLD_EXPIRED` and cannot resurrect the seats (J4).

### T5 — Cancel confirmed booking (plus optional seat release and simulated refund)

1. Check configured policy and that departure has not passed.
2. Record `booking_cancellations` with **separate** `cancellation_status`, `seat_release_status`, `refund_status` (N3); unique `booking_cancellations.booking_id`.
3. Seat release is unique per booking (`seat_releases.booking_id` unique); restoration happens at most once.
4. Simulated refund recorded, linked to the (single) succeeded payment, if one exists.

## 4. Race Conditions and Failure Scenarios

| # | Race / failure scenario | Mechanism / mitigation | Residual risk |
|---|---|---|---|
| R1 | Concurrent requests with the same `Idempotency-Key` | Unique constraint on `idempotency_key`; one insert wins; losers replay stored result or get `409 IDEMPOTENCY_PAYLOAD_MISMATCH` if payload differs | None if constraint exists; verify via concurrency tests |
| R2 | Concurrent bookings for the last seat(s) | `UPDATE ... WHERE available_count >= :qty` inside T1; only requests that decrement available succeed; others get `409 INSUFFICIENT_AVAILABILITY` | None; capacity CHECK backs this up |
| R3 | Payment confirm racing hold expiry | T2 re-checks `expires_at > now()` under lock; if expired, the payment endpoint returns `409 HOLD_EXPIRED` and the hold is expired/released | A confirm that started before expiry must not succeed after expiry |
| R4 | Concurrent cancellation requests on one booking | Unique `booking_cancellations.booking_id`; first writes, replays return existing states; seat release unique (I5) | Duplicate restoration prevented |
| R5 | Admin capacity edit racing holds | T6 requires `capacity >= held_count + confirmed_count`; version conflict returns `409 INVENTORY_CONSTRAINT_VIOLATION` | Admin edit may be rejected, requiring reload |
| R6 | Duplicate webhook delivery (future live provider) | Authenticated event-ID dedup; processed event stored; replay returns no side effects | Requires future webhook verification design (OWASP Webhook Security Cheat Sheet) |
| R7 | Replaying a payment request after success | Same `Idempotency-Key` on `POST /api/bookings/{id}/payments` returns stored result; no second confirmation, no second PNR | None if key enforced |
| R8 | Process crash mid-transaction | PostgreSQL rolls back the transaction; retry with the same idempotency key is safe (idempotency key insert is the first step) | No partial state |

Failure recovery scenarios:

- **Transaction rollback (constraint violation, serialization failure, crash):** all T1–T5 writes roll back; client retries with the same `Idempotency-Key` reproduce a safe result (or `409` conflict).
- **Lost HTTP response after `201 HELD`:** client retries with the same `Idempotency-Key`; stored hold is returned; no duplicate hold.
- **Lost HTTP response after payment success:** retry with the same payment `Idempotency-Key` returns the stored confirmation; no double PNR or double inventory confirmation.
- **Hold expiry cleanup job failure/skip:** lazy expiry on inventory read/write still releases seats; cleanup is idempotent.
- **DB connection loss:** in-flight transactions abort; no partial inventory/hold state; safe errors with `requestId`.

## 5. Payment Idempotency and Webhook Handling (Future)

MVP: no external gateway and no webhook endpoint (D3). Payment idempotency is enforced by the `Idempotency-Key` on `POST /api/bookings` and `POST /api/bookings/{id}/payments` (API_SPECIFICATION.md §1.4, §9) plus unique `provider_reference` and the single-`SUCCEEDED`-per-booking constraint (I3).

Future live provider (only if approved): deliveries must be verified per OWASP Webhook Security Cheat Sheet — HMAC signature over raw body, timestamp freshness, event-ID dedup, POST-only, generic `401` on invalid signature, `200` only after durable processing. This is documented in `docs/security/SECURITY_AND_THREAT_MODEL.md` §8 and `docs/adr/0005-payment-integration.md`.

## 6. Test Requirements

The following tests (from `TESTING_STRATEGY.md`) must pass for these mechanisms:

- Concurrency: 50–100 concurrent bookings for limited seats → exactly N successes, no over-allocation (J8).
- Idempotency replay storm: same `Idempotency-Key` concurrently → one booking/hold; same key with different payload → `409 IDEMPOTENCY_PAYLOAD_MISMATCH`.
- Hold expiry vs. payment race: confirm and expiry at the same instant → confirm rejected if hold expired.
- Payment double submit: same key → one confirmation, one PNR.
- Cancellation: repeated cancellation → one cancellation record, one seat release, one refund.
- State consistency queries: zero rows violating I1–I6 (see OPERATIONS_GUIDE metrics).

## 7. Known Open Decisions Affecting Reliability

| ID | Impact on this design |
|---|---|
| K2, DQ9 | Whether seat release on cancellation is immediate or deferred changes T5 release timing only; uniqueness (I5) is unaffected |
| DQ5 | Handling of a payment `UNKNOWN` outcome (pending/unknown resolution) would add a distinct state transition to guard against double refund/confirmation |
| C3 | Exact booking state enum (pre-confirmation reference, PNR timing) affects T2/T3 transition guards |
| C4, C5 | Cancellation cutoff/refund formula/terminology affect T5 policy checks and refund records only |
