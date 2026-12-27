# PERFORMANCE_PLAN.md — Performance and Scalability Plan

**Status:** Design plan for approval. Based on `docs/planning/PROJECT_SPECIFICATION.md` (D7, J8), `docs/architecture/TECH_STACK_DECISIONS.md` (§3.5, §4), `docs/database/DATABASE_DESIGN.md`, `docs/testing/TESTING_STRATEGY.md`, and `docs/operations/OPERATIONS_GUIDE.md`. No code, tests, or infrastructure were created or modified.

## 1. Purpose and Non-Goals

This plan defines measurable performance targets and the minimal load-test scenarios for the MVP. It deliberately avoids premature optimization and unnecessary infrastructure:

- No caching layer (Redis, CDN, in-memory cache) in MVP.
- No separate queue/worker service (hold expiry is lazy + periodic cleanup in the app process).
- Only the indexes required by the query patterns are specified.
- Targets are tied to approved requirements: D7 (100–500 simulated users; 50–100 concurrent; <500 ms normal API), J8 (zero concurrent seat conflicts), and the transaction design in TECH_STACK_DECISIONS §4.

## 2. Measurable Performance Targets

Targets apply to **normal** API responses (requests that are not blocked behind intentional row-lock serialization in a contended hot-seat scenario).

| Metric | Target | Measurement method |
|---|---|---|
| Normal API response time (p95) | < 500 ms | Test reporter over Vitest/Playwright runs with a controlled concurrent load |
| Normal API response time (p99) | < 500 ms | Same |
| Search query (`GET /api/seats/availability`) | p95 < 500 ms | Concurrent search scenarios (§5.1) |
| Booking hold creation (`POST /api/bookings`) under normal load | p95 < 500 ms | Concurrency scenario §5.2 |
| Simulated payment submission | p95 < 500 ms | Concurrency scenario §5.3 |
| Cancellation request | p95 < 500 ms | Cancellation scenario §5.5 |
| Capacity invariants | 0 violations | Query checks after every load run (see DATA_RECOVERY §2) |
| Concurrent seat allocation | 0 over-allocation, 0 duplicate bookings/PNRs | Concurrency scenarios §5.2–§5.4 |
| Admin data queries (catalogue lists) | p95 < 500 ms | Admin catalogue scenarios |

Targets are recorded in the test evidence; thresholds for alerting are marked TBD (see OPERATIONS_GUIDE).

## 3. Scenario Setup (Common)

- Test database: disposable PostgreSQL 19 (Docker Compose locally; service container in CI).
- Seed data: fictional DEMO DATA only (K4 approval required for final content).
- Load driver: Vitest concurrency tests or Playwright `page.route`-based request fan-out; 50–100 concurrent simulated users (J8).
- Workload: search → hold → payment (success/failure/cancelled) and cancellation; each scenario isolated in time and resets state between runs.
- Measurement: record per-request latency, status code, and DB query plan for representative endpoints.

## 4. Train Search Query Performance

Search (`GET /api/seats/availability`) joins stations, routes, route_stops, schedules, seat_inventory, and fares, filtered by origin, destination, travel date, and passenger count.

Required indexes (from `DATABASE_DESIGN.md` §3 and search patterns):

- `seat_inventory(train_id, travel_date, seat_class_id)` for inventory lookups.
- `routes(train_id)`, `routes(origin_station_id)`, `routes(destination_station_id)`.
- `route_stops(route_id, stop_sequence)`.
- `schedules(train_id, effective_from, effective_to)`.

Target: p95 < 500 ms for search under 100 concurrent search requests. If the planner needs an index not listed, add only the minimal one justified by the query plan (avoid premature indexing).

## 5. Load Testing Scenarios

### 5.1 Search under load

- 100 concurrent searches with varied origin/destination/date/passenger count.
- Pass criteria: p95 < 500 ms; zero invented results; no duplicate rows.

### 5.2 Concurrent booking holds (capacity race)

- Inventory capacity fixed at N (e.g., 5); 100 concurrent `POST /api/bookings` each requesting 1 seat.
- Pass criteria: exactly N succeed with `201 HELD`; the rest get `409 INSUFFICIENT_AVAILABILITY`; `available_count = 0`; no over-allocation (I2); duplicate idempotency keys (if replayed concurrently) produce exactly one booking.

### 5.3 Payment under load

- N held bookings; N concurrent `POST /api/bookings/{id}/payments` with outcome `SUCCESS`.
- Pass criteria: each booking becomes `CONFIRMED` with a unique PNR; exactly one `SUCCEEDED` payment per booking (I3); no duplicate PNRs.

### 5.4 Payment failure storm

- N held bookings; N concurrent payment submissions with outcome `FAILURE` or `CANCELLED`.
- Pass criteria: all bookings → `HOLD_RELEASED`; holds released exactly once; no PNR; available/held counters consistent.

### 5.5 Cancellation under load

- N confirmed bookings; N concurrent cancellation requests (same or different bookings).
- Pass criteria: each booking has exactly one cancellation record; seat releases unique per booking (I5); repeated requests idempotent; simulated refunds recorded once.

### 5.6 Mixed production-like workload

- Interleave search, hold, payment, expiry cleanup, cancellation, and admin reads with 50–100 concurrent users.
- Pass criteria: normal endpoints p95 < 500 ms; zero capacity violations; all state invariants (I1–I6) hold.

## 6. Database Indexing (Minimal Set)

Only indexes required by the queries above are specified (avoid over-indexing):

- `seat_inventory(train_id, travel_date, seat_class_id)` (search/lock ordering).
- `seat_inventory(id)` (primary key already).
- `seat_holds(status, expires_at)` for expiry cleanup.
- `bookings(user_id, created_at DESC)` for ticket history.
- `booking_requests.idempotency_key` (unique constraint already indexes it).
- `bookings.pnr` (unique constraint already indexes it).
- `payments(booking_id)`, `refunds(booking_id)`, `audit_logs(created_at, actor_user_id)` for joins/lookups.
- `route_stops(route_id, stop_sequence)`, `schedules(train_id, effective_from, effective_to)`.

Do not add indexes beyond these without an observed query-plan regression (premature optimization).

## 7. Caching Opportunities (Explicitly None in MVP)

- No caching layer (no Redis, no in-memory cache, no CDN) is planned.
- Read-only DEMO DATA catalogue endpoints could be cached only if measured need arises (after load testing shows search latency > target), using short TTLs and invalidation on admin writes; this is deferred by design (AGENTS.md minimal dependencies).

## 8. Rate Limiting

Numeric limits are not invented here; configure after load testing (see `SECURITY_AND_THREAT_MODEL.md` §8). Rate limits protect the load scenarios from abuse; they must not distort the concurrency measurements.

## 9. Background Jobs

- Hold expiry cleanup is a periodic in-process job (lazy expiry on read/write already covers most cases).
- No queue service in MVP (TECH_STACK_DECISIONS §19 excludes caching/queues).
- Audit retention and refund processing are synchronous with their transactions (no background job).

## 10. Monitoring and Alerting

Reuse `docs/operations/OBSERVABILITY.md` metrics and `docs/operations/OPERATIONS_GUIDE.md` alerts:

- Alert on instance down/OOM, sustained 5xx, p95 > 500 ms, capacity invariant violations, duplicate idempotency/PNR (reconciliation checks), hold expiry backlog not converging.
- Record scenario results as evidence for D7/J8 acceptance.

## 11. Priorities (Minimal Viable Performance)

1. Correctness invariants and concurrency safety first (zero over-allocation, idempotency).
2. Index only what the load scenarios show is needed (search, inventory lookup, expiry cleanup).
3. Add caching only after the targets above pass under the defined scenarios.
4. Scale only after the 50–100 concurrent scenarios pass; do not scale prematurely (100–500 simulated users is the stated envelope, D7).
