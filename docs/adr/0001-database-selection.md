# ADR-0001: Use PostgreSQL 19 as the database

- Status: **Proposed (pending approval)**
- Date: 2026-12-28
- Deciders: pending (see `docs/planning/OPEN_QUESTIONS.md` approval gates)

## Context

The MVP domain is relational: stations, routes, ordered route stops, schedules, seat classes, coaches, fares, inventory keyed by `(train, travel date, coach, seat class)`, bookings, idempotency requests, payments, cancellations, seat releases, refunds, and an append-only audit log. The requirements demand atomic, concurrency-safe seat allocation and unique idempotency keys and PNRs (N1, D2, D3, J8). `docs/database/DATABASE_DESIGN.md` §3 specifies primary/foreign keys, unique constraints, and check constraints; `docs/database/DATABASE_DESIGN.md` §4 specifies hold/confirm/release transactions; `docs/architecture/TECH_STACK_DECISIONS.md` §3.2 compared PostgreSQL 19 against MongoDB 9.

## Options

1. **PostgreSQL 19** (recommended in `TECH_STACK_DECISIONS.md` §3.2).
2. **MongoDB 9**.
3. Other (SQLite, CockroachDB) — considered out of scope for the MVP.

## Decision

Adopt **PostgreSQL 19** (the current supported major) as the sole application database.

## Consequences

- PostgreSQL provides declarative constraints (UNIQUE, CHECK, FK), MVCC, `SELECT ... FOR UPDATE`, conditional `UPDATE ... WHERE available_count >= :qty`, and `SERIALIZABLE` with automatic retry on serialization failure; these are required for atomic inventory/booking invariants.
- MongoDB was rejected because multi-document ACID transactions exist but cross-document invariant enforcement (FK-like behavior) would be application-managed, adding retry/error-handling risk without the same declarative safety net.
- Trade-off: a single database for all modules (coarse if the platform later needs separate databases); managed PostgreSQL cost and version pinning are accepted.
- No ORM is planned; migrations will be plain SQL executed by a small runner (see `docs/development/PROJECT_STRUCTURE.md`).
