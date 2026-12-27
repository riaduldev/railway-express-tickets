# ADR-0004: Booking concurrency strategy

- Status: **Proposed (pending approval)**
- Date: 2026-12-28
- Deciders: pending

## Context

Requirements demand atomic, conflict-free seat allocation and idempotent booking requests (N1, D2, N3, J8): no over-allocation, no duplicate bookings, no duplicate seat restoration. `docs/architecture/TECH_STACK_DECISIONS.md` §4 and `docs/database/DATABASE_DESIGN.md` §4 specify the transaction approach: short transactions, explicit row locking plus conditional updates, unique constraints for idempotency keys and PNRs, lazy hold expiry plus cleanup, and no DB lock held during payment simulation.

## Options

1. **Short transactions with `SELECT ... FOR UPDATE` plus conditional `UPDATE ... WHERE available_count >= :qty`** (recommended).
2. **`SERIALIZABLE` isolation with automatic retry** on conflict.
3. **Optimistic concurrency via a version column only** (no row locking).

## Decision

Adopt **option 1**: in T1, lock the `seat_inventory` row(s) with `SELECT ... FOR UPDATE` and perform an actual conditional `UPDATE ... WHERE available_count >= :seat_count` inside the same short transaction; enforce `UNIQUE` on `booking_requests.idempotency_key` and on `bookings.pnr`; release/cancel inventory updates atomically with booking state changes; expire stale holds lazily and via periodic cleanup, guarded on hold status so restoration happens at most once.

## Consequences

- Pros: zero over-allocation under 50–100 concurrent users (J8); invariants enforced in the database (CHECK constraint `held + confirmed + available = capacity`).
- Cons: hot-seat contention intentionally serializes requests targeting the same coach/class; transactions must stay short to meet the <500 ms target.
- `SERIALIZABLE` was rejected as the primary mechanism because row locking plus conditional updates is more predictable for this access pattern (PostgreSQL documents warn `SELECT FOR UPDATE` alone does not protect against later conflicting updates unless the row is actually updated).

See `docs/architecture/TECH_STACK_DECISIONS.md` §4 and `docs/database/DATABASE_DESIGN.md` §4.
