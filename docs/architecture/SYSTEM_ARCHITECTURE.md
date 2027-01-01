# SYSTEM_ARCHITECTURE.md — Railway Ticket Booking Platform

**Status:** Aligned with the actual technology stack (user decision, 2027-01-01): **Next.js 16 App Router frontend**, **Express.js + TypeScript REST API backend**, **MongoDB Native Driver**, backend **modular monolith**. Earlier proposals in `TECH_STACK_DECISIONS.md`, `DATABASE_DESIGN.md`, `BOOKING_RELIABILITY.md`, `DATA_RECOVERY.md`, and ADR-0001–0004 described PostgreSQL 19 + Next.js Route Handlers; those documents are **pending alignment** and are preserved where compatible. Business-policy IDs (K1–K11, C1–C9, DQ1–DQ11) reference `docs/planning/OPEN_QUESTIONS.md` and remain unresolved where noted.

## 1. Architecture Overview

**Style:** Logically separated frontend and backend:
- **Frontend:** Next.js 16 App Router (strict TypeScript), located in `web/apps/web` (nested workspace).
- **Backend:** Express.js 5 + TypeScript REST API under `/api/v1`, located in `api/` — a **modular monolith** with strict module boundaries (`api/src/modules/*`) and framework-independent domain services for testability.
- **Database:** MongoDB Native Driver (`mongodb`), database `railwayDB`; connection URI supplied via `DATABASE_URL` in `.env` (no URI hardcoded in source).

```mermaid
flowchart TB
  Browser["Browser UI (WCAG 2.1 AA)\nDEMO DATA notice"] -->|HTTPS| Web["Next.js 16 App Router\nweb/apps/web (React UI)"]
  Web -->|"REST over HTTPS (/api/v1)"| Api["Express.js + TypeScript API\napi/src (modular monolith)"]
  Api --> Kernel["Shared backend kernel\nMongoDB client / errors / validation / RBAC guard"]
  Api --> Modules

  subgraph Modules["Modular Monolith: api/src/modules"]
    direction TB
    Identity["identity\nRBAC + staff approval"]
    Railway["railway-data\nstations/trains/routes/schedules/fares"]
    Inventory["inventory\navailability + timed holds"]
    Booking["booking\nidempotency + passengers + PNR"]
    Payment["payment\nSimulatedProvider"]
    Cancel["cancellation\npolicy + seat release + refunds"]
    Ticket["ticketing\nview + printable ticket"]
    Config["configuration\nsettings + shared validation rules"]
    Audit["audit\nappend-only log"]
  end

  Modules --> Kernel
  Kernel --> Mongo[("MongoDB (Native Driver)\ncollections: trains, payments, ...\nDATABASE_URL from .env")]
  Payment -.->|provider interface| Sim["Simulated Payment Adapter\n(no real gateway in MVP)"]
  Railway -.->|future adapter| FutureRD["Authorized Rail Data Adapter\nnot in MVP (DQ10)"]
  Identity -.->|future adapter| Mail["Email Provider for reset\nchannel pending (C9)"]
```

## 2. Frontend and Backend Responsibilities

| Concern | Frontend (`web/apps/web`, Next.js App Router / React) | Backend (`api/`, Express Route modules + module services) |
|---|---|---|
| Validation | Display rules fetched from `/api/v1/config/validation`; client-side feedback | **Authoritative** validation using the same server config (N2); never trust client input |
| Authorization | Hide UI controls by role; never treat as security | Enforce RBAC on every protected Express route and service call; role read from server-side session (not client) |
| Search & pricing | Render search form, results, empty/error states, DEMO DATA notice | Query `railway-data` + `inventory`; compute availability/fare from seeded data only |
| Booking | Collect 1–4 passengers, generate/send idempotency key per booking request (K3 origin pending) | Atomic hold, passenger validation, idempotency enforcement, PNR after confirmed payment |
| Payment | Show simulated success/failure/cancellation controls and current booking state | Transition state atomically; release or confirm inventory; audit |
| Tickets | Accessible ticket view and print layout with DEMO DATA notice | Authorize ownership; render ticket data only for confirmed bookings |
| Cancellation/refunds | Show policy-driven eligibility, separate cancellation/seat-release/refund status | Evaluate configured policy; atomic cancellation + seat release scheduling; simulated refund |
| Admin/staff | Forms for users, railway data, inventory, bookings, settings, audit logs | Validate, enforce scope (C6–C8), keep DEMO DATA designation non-removable (K4), audit |

## 3. Modular Monolith Structure (backend) & Frontend Workspace

Current backend layout (`api/`):

```
api/
├── package.json, tsconfig.json
└── src/
    ├── server.ts              # Express listen + MongoDB connection startup
    ├── app.ts                 # Express app, /api/v1 router mount
    ├── config/db.ts           # MongoClient from DATABASE_URL, db = client.db('railwayDB')
    ├── routes/index.ts        # /trains, /payment, /availability routers
    └── modules/
        ├── train/             # train.{model,service,controller,routes}.ts  (collection: trains)
        ├── payment/           # payment.{model,service,controller,routes}.ts (collection: payments)
        └── availability/      # availability.routes.ts
```

Target backend layout (expand incrementally; keep the existing module pattern):

```
api/src/modules/
  identity/             # RBAC, staff approval workflow, session strategy (pending decision)
  railway-data/         # stations, trains, routes, stops, schedules, coaches, fares; DEMO DATA enforcement
  inventory/            # availability, atomic allocation, hold expiry
  booking/              # idempotency, booking lifecycle, passengers, PNR generation
  payment/              # PaymentProvider interface + SimulatedProvider
  cancellation/         # policy evaluation, cancellation, seat release, refunds
  ticketing/            # ticket data assembly + print view model
  configuration/        # settings, shared validation rules, defaults
  audit/                # append-only audit log writer, secret sanitization
```

Frontend workspace (`web/`, separate nested git repository, plain npm scripts — no Turborepo task runner):

```
web/
├── package.json          # npm run <task> -w apps/web
└── apps/web/            # Next.js 16 App Router UI
```

**Dependency rules**
- Express Route modules → module services → shared kernel → MongoDB Native Driver. UI never queries the DB directly.
- Allowed horizontal dependencies: `booking → inventory, payment, ticketing, configuration, audit`; `cancellation → inventory, payment, configuration, audit`; `railway-data / inventory / identity → configuration, audit`; `payment → configuration, audit`.
- No module writes another module's collections directly; cross-module reads go through exported service functions.
- All business logic lives in plain TypeScript services (no Express/Next.js imports) so it can be tested with Vitest against a test MongoDB database.

## 4. Authentication and Authorization Flow

1. **Role model (D6):** `PASSENGER` (own bookings, payments, cancellations, ticket history/printing), `STAFF` (only if `staff_approvals.status = APPROVED`; assigned schedules and booking-assistance scope pending C7), `ADMIN` (users/approvals, railway data, inventory, bookings, settings, audit logs; override bounds pending C8; cannot disable DEMO DATA mode, K4). Unapproved staff accounts cannot log in or act.
2. **Request:** every protected Express route loads the server-side session → user + role → `requireRole(allowedRoles)` before calling any service. Guest search is gated by C1.
3. **Session mechanism (D5): OPEN DECISION.** Requirements mandate email/password, salted secure hashing, password reset, secure revocable sessions, backend authorization, and no MFA in MVP. The earlier PostgreSQL/Better Auth proposal does not apply to MongoDB; the concrete session/auth implementation must be decided before building identity. Delivery channel pending C9; tokens/passwords never logged (N4).
4. **Rate limiting & CSRF:** rate limits on auth, booking, payment, and cancellation routes (numeric limits TBD after load testing); SameSite secure cookies and origin/fetch-metadata checks for state-changing requests.

## 5. Core Modules and Dependencies

| Module | Owns | Depends on |
|---|---|---|
| `configuration` | `settings` collection; shared validation contract (max passengers, window, hold TTL, cancellation policy, retention) | shared |
| `identity` | user/session collections (pending decision), `staff_approvals`, role assignment, admin approval | configuration, audit, shared |
| `railway-data` | `stations`, `trains`, `routes`, `route_stops`, `schedules`, `seat_classes`, `coaches`, `fares`; DEMO DATA enforcement | configuration, audit, shared |
| `inventory` | `seat_inventory`, `seat_holds`, atomic allocation, hold expiry | configuration, audit, shared |
| `booking` | `booking_requests` (idempotency), `bookings`, `booking_passengers`, PNR generation, orchestration | inventory, payment, ticketing, configuration, audit, shared |
| `payment` | `PaymentProvider` interface, `SimulatedProvider`, `payments` | configuration, audit, shared |
| `cancellation` | `booking_cancellations`, `seat_releases`, `refunds`, policy evaluation | inventory, payment, configuration, audit, shared |
| `ticketing` | Ticket view/print model, DEMO DATA disclaimer | configuration, shared |
| `audit` | `audit_logs` append-only writes, secret redaction | shared |

## 6. Operation Boundaries and Consistency Rules

Business operations T1–T7 remain the authoritative consistency boundaries. Implementation uses MongoDB Native Driver capabilities; the earlier PostgreSQL `SELECT ... FOR UPDATE` / `withTransaction()` / `CHECK` mechanisms are **superseded** and the MongoDB concurrency design is an **OPEN DECISION** (must still guarantee the invariants: no over-allocation, unique idempotency keys and PNRs, at most one seat restoration, no double confirmation/refund).

| ID | Operation | Consistency intent | Open gates |
|---|---|---|---|
| T1 | **Create hold** | Verify config (window, passenger limit, validation); enforce unique `idempotency_key`; atomically allocate seats and create `bookings` (HELD), `booking_passengers`, `seat_holds` with `expires_at`; audit | K1, K3, C2, DQ1 |
| T2 | **Confirm payment (success)** | Lock/check booking + hold not expired; move held→confirmed; generate unique PNR; `bookings.status = CONFIRMED`, `payments.status = SUCCEEDED`; audit | C3, DQ5, DQ7 |
| T3 | **Payment failure / cancellation** | Mark payment `FAILED`/`CANCELLED`; release hold once; booking → `HOLD_RELEASED`; audit | C5, DQ5 |
| T4 | **Expire holds** | Lazy expiry on read/write plus periodic cleanup: transition expired `seat_holds` to `EXPIRED`, restore counts once; audit | DQ6 |
| T5 | **Cancel confirmed booking + release + refund** | Separate `booking_cancellations`, `seat_releases`, `refunds` records; policy check (before departure, configured cutoff); atomic cancellation state change and seat-release scheduling; unique release per booking prevents duplicate restoration; simulated refund recorded | K2, C4, C5, DQ9 |
| T6 | **Admin inventory/schedule update** | Validate against active holds and confirmed counts; update `seat_inventory`/`schedules` with audit; no silent invalidation of confirmed bookings | C6, DQ4 |
| T7 | **Staff approval / role change** | Update `staff_approvals` + user role atomically with audit | C7, C8 |

**Idempotency:** `booking_requests.idempotency_key` is unique; repeated requests with the same key return the stored result (or conflict error if payload differs) — exact replay semantics pending K3. `seat_releases` carries a unique booking/reference key so inventory can never be restored twice.

**Demo-data protection:** railway data rows carry `is_demo = true` by default; configuration prevents disabling DEMO DATA mode or removing DEMO DATA labeling in MVP (K4/N5).

## 7. External Integrations

| Boundary | MVP | Future extension |
|---|---|---|
| Rail data provider | Seeded fictional DEMO DATA only; no Bangladesh Railway API (D1) | `RailDataProvider` interface; authorized integration adapter added later (DQ10) |
| Payment provider | `SimulatedProvider` (success/failure/cancellation); no credentials, no gateway (D3) | Live adapter chosen by business decision; reuse payment idempotency and webhook-style state handling |
| Email / password reset | Simulated or deferred pending C9 | `EmailProvider` interface with secrets from environment/secret store |
| Observability | Application logs with secret redaction (N4) | Optional error/telemetry service subject to privacy review (DQ11) |

## 8. Unresolved Decisions Affecting Architecture

| ID | Impact |
|---|---|
| K1, N2 | Shared validation values (gender, age) must be approved before booking validation is final |
| K2, N3, DQ9 | Determines whether seat release on cancellation is inside T5 or atomically scheduled/deferred |
| K3, DQ7 | Idempotency key origin/replay and PNR format constrain `booking_requests` and PNR generation |
| C1 | Guest vs. login-required search affects route guards |
| C2, DQ1, DQ2 | Count vs. seat-number allocation and segment vs. whole-train inventory affect inventory model and ticket model |
| C3, DQ5 | Pre-confirmation booking reference and payment "pending/unknown" state affect booking state machine |
| C4, C5 | Cancellation cutoff/refund formula and state terminology affect `cancellation` module |
| C6, C7, C8 | Admin edit guardrails and staff/admin scopes affect T6/T7 authorization |
| C9, DQ10, DQ11 | Reset delivery, integration boundary, and legal/privacy obligations |
| — | **Stack-dependent decisions pending:** MongoDB session/auth mechanism (D5), MongoDB atomic inventory/concurrency and index strategy (N1/N3/J8), deployment topology for Express + Next.js + MongoDB |
