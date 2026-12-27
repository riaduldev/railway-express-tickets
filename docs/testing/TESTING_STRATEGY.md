# TESTING_STRATEGY.md — Railway Ticket Booking Platform

**Status:** Testing plan for approval. Based on `docs/planning/PROJECT_SPECIFICATION.md` (D1–D8, N1–N5, FR-1–FR-13, J1–J9), `docs/architecture/TECH_STACK_DECISIONS.md`, `docs/api/API_SPECIFICATION.md`, and `docs/security/SECURITY_AND_THREAT_MODEL.md`. No application code or tests implemented. All test data is fictional **DEMO DATA**; no real payments or official railway data.

## 1. Objectives and Tooling

| Objective | Tool / method (from `TECH_STACK_DECISIONS.md`) |
|---|---|
| Fast feedback on pure logic | **Vitest** unit tests |
| Database constraints, transactions, authz, API contract | **Vitest** integration tests against a real PostgreSQL 19 test database (Docker Compose locally; PostgreSQL service container in CI) |
| Real user journeys, accessibility, responsive/print | **Playwright** E2E + `@axe-core/playwright` automated accessibility checks |
| Concurrency and performance | Playwright/Vitest concurrent workers against test PostgreSQL, measuring <500ms normal API target (D7/J8) |
| Automated verification | **GitHub Actions**: typecheck → lint → unit → integration → migration check → build → E2E/accessibility → dependency audit |

**Testing pyramid:** many unit tests → focused integration tests → smaller set of end-to-end journey tests. Business logic lives in framework-independent TypeScript services (`SYSTEM_ARCHITECTURE.md §3`) so most behavior is testable without HTTP or UI.

## 2. Test Environments and Data Rules

- **Unit environment:** no database; pure functions and mocked module interfaces (e.g., `SimulatedProvider`, `EmailProvider`).
- **Integration environment:** dedicated PostgreSQL test database, migrations applied before tests, each test runs in an isolated transaction/state reset; never point tests at a development or production database.
- **E2E environment:** disposable app instance with seeded fictional DEMO DATA and test accounts for `PASSENGER`, unapproved `STAFF`, approved `STAFF`, and `ADMIN`.
- **Secrets:** test-only placeholder values from environment variables (`.env.example`); no real credentials or gateway keys in tests or CI logs.
- **Determinism:** control clock where hold expiry/cancellation cutoff matters; after each test verify no leaked sessions, holds, or audit rows affect later tests.

## 3. Unit Tests

| Area | Cases |
|---|---|
| Configuration & validation | Rules loaded from configured settings (N2/FR-13); max passengers (default 4), booking window (default 30 days), hold TTL (default 10 minutes) enforced from config, not hardcoded; approval-pending gender/age rejects submission rather than inventing values (K1) |
| Shared config payload | `GET /api/config/validation` shape, `approvalPending`/`null` values, non-removable `demoMode: true` |
| Formatting & calculation | Fare multiplication by passenger count (uniform per passenger assumption, §10 of spec); ISO date/UTC handling; table/currency formatting; no float rounding errors (use numeric/decimal strings) |
| State machines | Allowed transitions: `HELD → CONFIRMED`, `HELD → HOLD_RELEASED`, `CONFIRMED → CANCELLED`; no transition from `HOLD_RELEASED` to `CONFIRMED`; separate cancellation/seat-release/refund states (N3) |
| Idempotency helpers | Payload hash comparison; same key + same payload vs. same key + different payload (K3); key generation uniqueness |
| PNR / reference helpers | Uniqueness generation and format adherence once DQ7 is approved (no invented format in MVP) |
| Audit redaction | Passwords, session tokens, reset tokens, `Idempotency-Key`, signature headers, and payment secrets scrubbed from audit metadata and log lines (N4/J9) |
| Error mapping | Domain errors map to safe API codes/messages without internal details (§1.2 of API spec) |
| Security helpers | Role guard logic, `Origin`/Fetch-Metadata evaluation, allowlist column mapping for sorting |

## 4. Integration Tests (Real PostgreSQL)

| Area (transaction) | Cases |
|---|---|
| Schema constraints (§3 of `DATABASE_DESIGN.md`) | FK enforcement; `UNIQUE` on email, session token, `idempotency_key`, `pnr`, `provider_reference`, `seat_holds.booking_id`, `booking_cancellations.booking_id`, `seat_releases.booking_id`; `CHECK (held_count + confirmed_count + available_count = capacity)` rejects over-capacity writes |
| T1 Create hold | Valid hold decrements `available_count`, increments `held_count`, creates booking + passengers + hold with `expires_at`; rejects insufficient availability, out-of-window date, passenger > configured max; `idempotency_key` unique under replay; no PNR issued |
| T2 Confirm payment | `SUCCESS` converts held → confirmed, assigns unique PNR, records `SUCCEEDED` payment; expired hold rejected (`409 HOLD_EXPIRED`); second success blocked (`409 PAYMENT_ALREADY_SUCCEEDED`) |
| T3 Payment failure / cancellation | `FAILURE` and `CANCELLED` release hold once, set `HOLD_RELEASED`, no PNR; retry creates a new payment attempt on a new hold only |
| T4 Hold expiry | Lazy expiry on read/write and periodic cleanup release counts once; repeated cleanup is idempotent; replay after expiry cannot resurrect seats (J4) |
| T5 Cancel + release + refund | Separate `cancellation_status`, `seat_release_status`, `refund_status`; seats restored at most once; repeated cancellation returns existing states; post-departure blocked; cutoff policy enforced (C4/K2/DQ9) |
| T6 Admin edits | Capacity below `held_count + confirmed_count` rejected (`409`); schedule/route edits with active holds/confirmed bookings guarded (C6/DQ4); `is_demo` immutability (`409 DEMO_LABEL_IMMUTABLE`); every mutation writes an audit log |
| T7 Staff approval / role change | Atomic approval + role update; unapproved staff denied; approval audited; session cache disabled so effect is immediate (J7) |
| API contract | Envelope (`data`, `pagination`, `meta.demo`, `demoNotice`), error format (`code`, `message`, safe `details`), pagination bounds, invalid UUID/date/query handling, 404 for unknown resource |
| Search & availability | Matching journeys/coaches/fares only; empty `200` result with no fabricated data (J1); availability excludes held/confirmed counts correctly |

## 5. Authorization Test Matrix

Every row must be tested against representative protected endpoints: `GET /api/bookings`, `GET /api/bookings/{id}`, `POST /api/bookings`, `POST /api/bookings/{id}/payments`, `GET /api/tickets/{pnr}`, `POST /api/bookings/{id}/cancellation`, `GET /api/refunds/{id}`, `/api/admin/*`, `/api/staff/schedules`.

| Actor | Expected outcome |
|---|---|
| Guest (no session) | `401` on protected endpoints; `200` on `/api/health`, `/api/config/validation`; read-only catalogue/search per C1 (conservative default: `401` until C1 approved) |
| Passenger A on own resources | Allowed per booking state |
| Passenger A on Passenger B's booking/PNR/payment/refund/cancellation | Neutral `404 NOT_FOUND` — no data leakage (J6); never `200` with partial data |
| Unapproved Staff (`PENDING`/`REJECTED`) | `401`/`403 STAFF_APPROVAL_REQUIRED` on sign-in and all staff/admin endpoints (J7) |
| Approved Staff | Only C7-defined scope; until C7 resolved, cross-user actions denied |
| Admin | All admin endpoints within C8 bounds; cannot clear DEMO DATA label; no booking override endpoint exposed until C8 approved; admin write audited |

Also test **mass assignment**: sending `user_id`, `role`, `is_demo`, `status`, `pnr`, or inventory counters in request bodies must not alter those fields.

## 6. Concurrent Booking Tests (J8)

Goal: **50–100 concurrent users competing for limited seat inventory produce zero over-allocation, zero double seat allocation, zero duplicate PNRs, and normal API responses under 500ms.**

| Test | Setup | Assertions |
|---|---|---|
| Capacity race | Inventory `capacity = 5`; 100 concurrent `POST /api/bookings` for 1 seat each | Exactly 5 `201 HELD`, 95 `409 INSUFFICIENT_AVAILABILITY`; `available_count = 0`, `held_count = 5`; `CHECK` constraint never violated |
| Multi-seat race | `capacity = 10`; 60 concurrent requests of 2 seats each | Exactly 5 succeed; no partial allocation |
| Idempotency replay storm | 30 concurrent requests with the same `Idempotency-Key` and identical payload | Exactly 1 booking and 1 hold created; all others return stored result with `Idempotency-Replayed: true` |
| Conflicting idempotency payload | Same key, different payload under concurrency | One succeeds, others get `409 IDEMPOTENCY_PAYLOAD_MISMATCH` |
| Hold expiry vs. payment race | Hold near `expires_at`; concurrent payment success + cleanup job | Exactly one outcome (confirmed or released), never both; counters consistent |
| Confirmation race | Concurrent `SUCCESS` payments on same held booking | One `CONFIRMED` + one PNR + one `SUCCEEDED` payment; other gets `409` |
| Cancellation race | Concurrent `POST /cancellation` on one confirmed booking | One cancellation recorded; `seat_releases` count = 1; inventory restored once; one refund |
| Admin capacity edit race | Admin lowers capacity while holds are being created | `409 INVENTORY_CONSTRAINT_VIOLATION` or retry; `held + confirmed + available = capacity` always |
| Performance measurement | 50–100 concurrent mixed search/hold/payment requests against test PostgreSQL | p95 normal API <500ms; record environment, dataset size, and results; investigate lock contention if exceeded |

## 7. Payment, Cancellation and Refund Edge Cases

| Scenario | Expected behavior |
|---|---|
| `SUCCESS` on valid unexpired hold | `CONFIRMED`, unique PNR, ticket viewable/printable (J3) |
| `FAILURE` / `CANCELLED` simulated outcome | Hold released once, `HOLD_RELEASED`, no PNR, clear retry/search message (J4) |
| Payment on expired hold | `409 HOLD_EXPIRED`, no confirmation, no PNR |
| Payment on `CONFIRMED` or `HOLD_RELEASED` booking | `409 BOOKING_NOT_PAYABLE` / `PAYMENT_ALREADY_SUCCEEDED` |
| Duplicate payment submit (same `Idempotency-Key`) | Stored result returned; no second payment attempt/state change |
| Failure then new booking + success | Old hold released; new booking independent; no stale allocation |
| Cancellation permitted before departure | Separate cancellation, seat release, simulated refund states; seats restored once (J5/N3) |
| Cancellation after departure / outside configured cutoff | `409 DEPARTURE_PASSED` / `CANCELLATION_NOT_PERMITTED`; no seat restoration, no refund |
| Repeated cancellation request | Idempotent `200` with existing states; zero duplicate restoration or refund |
| Deferred seat release (if K2/DQ9 approves) | `202` response; release scheduled atomically with cancellation; status transitions observable; no double restoration |
| Refund lookup | Linked to correct `payment_id` and `booking_id`; ownership enforced |
| Future webhook (only if live provider approved) | With §9 of `SECURITY_AND_THREAT_MODEL.md`: invalid signature `401`, stale timestamp rejected, duplicate event ID processed once, out-of-order event handled via current state, `200` after durable processing |

## 8. Failure Recovery and Resilience Tests

| Failure | Expected recovery |
|---|---|
| DB connection loss / constraint error mid-transaction | Full rollback; inventory counters unchanged; safe `500 INTERNAL_ERROR` with `requestId`; no partial booking or payment |
| Deadlock or serialization failure | Bounded retry succeeds or returns safe conflict; no over-allocation |
| App process restart with active holds | `expires_at` persists in PostgreSQL; cleanup reclaims expired holds on next startup/periodic run |
| Expiry cleanup job failure/skip | Lazy expiry on inventory read/write still reclaims seats; next cleanup run is idempotent |
| Lost client response after successful `POST /api/bookings` | Client retries with same `Idempotency-Key` → returns original hold without duplicate |
| Lost client response after successful payment | Client retries with same payment `Idempotency-Key` → returns original confirmation/PNR without double confirmation |
| Audit write failure | Admin/booking operation fails closed (no un-audited mutation) |
| Rate limit exceeded | `429 RATE_LIMITED` + `Retry-After`; state unchanged |
| Backup/restore drill | Required before any production deployment; MVP is DEMO DATA only |

## 9. E2E and Accessibility Tests (FR-12/J1–J9)

**Playwright journeys:**
1. **J1:** Search DEMO DATA → valid results with DEMO DATA notice; invalid inputs show field errors; empty result shows clear empty state; no invented results.
2. **J2:** Register → login → request password reset → reset → old session invalidated, new login works; no account enumeration.
3. **J3:** Search → select coach/class → enter 1–4 passengers (config-driven) → hold → simulated `SUCCESS` → PNR issued → ticket view/print shows DEMO DATA notice.
4. **J4:** Hold expiry / `FAILURE` / payment `CANCELLED` → seats released, no PNR, retry message; idempotent replay cannot resurrect seats.
5. **J5:** Cancel eligible confirmed booking → three separate status panels; no duplicate restoration on repeat; post-departure cancellation blocked.
6. **J6:** Passenger A cannot view Passenger B's PNR/bookings; neutral "not found" state.
7. **J7:** Admin edits DEMO DATA (audited), cannot disable DEMO DATA label; unapproved staff denied; approval effective immediately.
8. **J8:** Concurrent load scenario (§6).
9. **J9:** Audit entries present with sanitized metadata; no secrets in logs; accessibility checks pass.

**Accessibility checks (WCAG 2.1 AA, N4):**
- Automated `@axe-core/playwright` on every key page and state (loading, empty, error, success), plus form-label and contrast assertions.
- Manual keyboard-only walkthrough (Tab order, skip link, dialog focus trap/Escape, no traps) recorded in test evidence.
- Manual screen-reader check of search, passenger form, hold countdown, cancellation states, and printable ticket.
- Responsive reflow at 320px and 200% zoom; print stylesheet retains DEMO DATA disclaimer.

## 10. CI/CD Pipeline (GitHub Actions)

1. `npm ci` (lockfile only) + `npm audit --audit-level=high` (OWASP A03).
2. TypeScript typecheck + lint.
3. Vitest unit tests.
4. Start PostgreSQL service container → apply migrations → Vitest integration tests (including authorization matrix).
5. Migration check (no pending drift).
6. Next.js production build.
7. Start disposable app + seeded DEMO DATA → Playwright E2E + accessibility checks.
8. Report results honestly; fail the pipeline on any failed assertion. No real credentials in CI; use GitHub Secrets only if/when deployment is approved.

## 11. Exit Criteria and Unresolved Decisions

**Exit criteria for MVP verification:**
- All unit/integration/E2E tests pass in CI; authorization matrix (§5) has zero failures.
- Concurrency targets met (J8: zero over-allocation, zero duplicate PNRs, normal API <500ms) with recorded measurements.
- J1–J9 acceptance criteria verified; automated accessibility checks pass and manual keyboard/screen-reader results recorded (N4/J9).
- No secrets or sensitive data in logs, errors, or audit metadata (SC-10).
- DEMO DATA labeling verified on every UI view and printed ticket (SC-11).

**Decisions blocking final test cases:**

| ID | Blocked test area |
|---|---|
| K1, N2 | Passenger gender/age validation cases and gating behavior |
| C1 | Guest vs. authenticated search authorization cases |
| C2, DQ1, DQ2 | Count vs. seat-number allocation, segment vs. whole-train inventory, ticket content assertions |
| C3, K3, DQ7 | Booking state enum, idempotency replay semantics, PNR format |
| C4, K2, C5, DQ9 | Cancellation cutoff/refund formula, 200 vs. 202 deferred release, state terminology |
| C6, DQ4 | Admin inventory/schedule edit guardrail assertions |
| C7, C8 | Staff and admin authorization matrix rows |
| C9 | Password reset delivery and token lifetime tests |
| K4, K5, DQ11 | Final DEMO DATA seed assertions, audit/passenger retention and disclaimer wording |
| DQ5 | Payment `UNKNOWN`/reconciliation cases if approved |
