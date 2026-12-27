# SYSTEM_ARCHITECTURE.md — Railway Ticket Booking Platform

**Status:** Design proposal for approval. Based on `docs/planning/PROJECT_SPECIFICATION.md` and `docs/architecture/TECH_STACK_DECISIONS.md`. No code implemented. Business-policy IDs (K1–K11, C1–C9, DQ1–DQ11) reference `docs/planning/OPEN_QUESTIONS.md` and remain unresolved where noted.

## 1. Architecture Overview

**Style:** Modular monolith (single Next.js 16 + strict TypeScript application, single PostgreSQL 19 database, Fly.io long-lived Node process + Managed Postgres). One deployable unit, strict module boundaries, framework-independent domain services for testability.

```mermaid
flowchart TB
  Browser["Browser UI (WCAG 2.1 AA)\nDEMO DATA notice"] -->|HTTPS| Next["Next.js 16 App Router\nPages + Route Handlers"]
  Next --> Kernel["Shared Kernel\nDB transaction helper / config / errors / RBAC guard"]
  Next --> Modules

  subgraph Modules["Modular Monolith: src/modules"]
    direction TB
    Identity["identity\nBetter Auth + RBAC + staff approval"]
    Railway["railway-data\nstations/trains/routes/schedules/fares"]
    Inventory["inventory\nseat_inventory + timed holds"]
    Booking["booking\nidempotency + passengers + PNR"]
    Payment["payment\nSimulatedProvider interface"]
    Cancel["cancellation\npolicy + seat release + refund"]
    Ticket["ticketing\nview + printable ticket"]
    Config["configuration\nsystem_settings + shared rules"]
    Audit["audit\nappend-only log"]

    Booking --> Inventory
    Booking --> Payment
    Booking --> Ticket
    Booking --> Config
    Booking --> Audit
    Cancel --> Inventory
    Cancel --> Payment
    Cancel --> Config
    Cancel --> Audit
    Railway --> Config
    Railway --> Audit
    Inventory --> Config
    Inventory --> Audit
    Identity --> Config
    Identity --> Audit
    Payment --> Audit
  end

  Modules --> Kernel
  Kernel --> PG[("PostgreSQL 19\nFly.io Managed Postgres")]
  Payment -.->|provider interface| Sim["Simulated Payment Adapter\n(no real gateway in MVP)"]
  Railway -.->|future adapter| FutureRD["Authorized Rail Data Adapter\nnot in MVP (DQ10)"]
  Identity -.->|future adapter| Mail["Email Provider for reset\nchannel pending (C9)"]
```

## 2. Frontend and Backend Responsibilities

| Concern | Frontend (Next.js App Router / React) | Backend (Route Handlers + module services) |
|---|---|---|
| Validation | Display rules fetched from `/api/config/validation`; client-side feedback for beginner-friendly UX | **Authoritative** validation using the same server config (N2); never trust client input |
| Authorization | Hide UI controls by role; never treat as security | Enforce RBAC on every protected Route Handler and service call; role read from DB session (not client) |
| Search & pricing | Render search form, results, empty/error states, DEMO DATA notice | Query `railway-data` + `inventory`; compute availability/fare from seeded data only |
| Booking | Collect 1–4 passengers, generate/send idempotency key per booking request (K3 origin pending) | Atomic hold, passenger validation, idempotency enforcement, PNR after confirmed payment |
| Payment | Show simulated success/failure/cancellation controls and current booking state | Transition state atomically; release or confirm inventory; audit |
| Tickets | Accessible ticket view and print layout with DEMO DATA notice | Authorize ownership; render ticket data only for confirmed bookings |
| Cancellation/refunds | Show policy-driven eligibility, separate cancellation/seat-release/refund status | Evaluate configured policy; atomic cancellation + seat release scheduling; simulated refund |
| Admin/staff | Forms for users, railway data, inventory, bookings, settings, audit logs | Validate, enforce scope (C6–C8), keep DEMO DATA designation non-removable (K4), audit |

## 3. Modular Monolith Structure

```
src/
  app/                    # Next.js App Router
    (public)/search/      # search UI (guest access pending C1)
    (auth)/login, register, reset-password
    (passenger)/bookings, tickets/[pnr]
    (staff)/schedules, bookings/assist
    (admin)/users, railway-data, inventory, bookings, settings, audit
    api/                  # thin HTTP adapters: parse, auth check, call service, map errors
  modules/
    identity/             # Better Auth setup, RBAC policy, staff approval workflow
    railway-data/         # stations, trains, routes, stops, schedules, coaches, fares
    inventory/            # seat_inventory, atomic allocation, hold expiry
    booking/              # idempotency, booking lifecycle, passengers, PNR generation
    payment/              # PaymentProvider interface + SimulatedProvider
    cancellation/         # policy evaluation, cancellation, seat release, refunds
    ticketing/            # ticket data assembly + print view model
    configuration/        # system_settings, shared validation rules, defaults
    audit/                # append-only audit log writer, secret sanitization
  shared/                 # PostgreSQL client + withTransaction(), domain errors, HTTP helpers, shared types
```

**Dependency rules**
- Route Handlers → module services → shared kernel → PostgreSQL. UI components never query the DB directly.
- Allowed horizontal dependencies: `booking → inventory, payment, ticketing, configuration, audit`; `cancellation → inventory, payment, configuration, audit`; `railway-data / inventory / identity → configuration, audit`; `payment → configuration, audit`.
- No module writes another module's tables directly; cross-module reads go through exported service functions.
- All business logic lives in plain TypeScript services (no Next.js imports) so it can be tested with Vitest against a real PostgreSQL test database.

## 4. Authentication and Authorization Flow

1. **Session:** Better Auth cookie-based DB sessions (`user`, `session`, `account`, `verification`); `cookieCache` disabled for immediate revocation on password reset and staff approval changes (TECH_STACK_DECISIONS §3.3).
2. **Request:** Route Handler calls shared `getSession()` → loads user + role from DB → `requireRole(allowedRoles)` before calling any service. Guest search is gated by C1.
3. **Roles (D6):**
   - `PASSENGER`: own bookings, payments, cancellations, ticket history/printing.
   - `STAFF`: only if `staff_approvals.status = APPROVED`; assigned schedules and booking assistance scope pending C7. Unapproved staff accounts cannot log in or act.
   - `ADMIN`: users/approvals, railway data, inventory, bookings, settings, audit logs; override bounds pending C8; cannot disable DEMO DATA mode (K4).
4. **Password reset (D5):** Better Auth email/password + reset flow; `revokeOtherSessions` on password change. Delivery channel pending C9; tokens/passwords never logged (N4).
5. **Rate limiting & CSRF:** Better Auth built-in auth rate limiting plus Route Handler rate limits on booking/payment/cancellation; SameSite secure cookies and origin checks for state-changing requests.

```mermaid
flowchart LR
  Request["HTTP Request + session cookie"] --> Handler["Route Handler"]
  Handler --> Auth["identity.getSession()\nDB-backed session"]
  Auth --> Role["Load role + staff approval status"]
  Role --> Guard{"requireRole(...)"}
  Guard -->|denied| Err["403 / 401 safe error\nno data leakage"]
  Guard -->|allowed| Service["Module Service\nwithTransaction()"]
  Service --> Audit["audit.write()\nsanitized metadata"]
```

## 5. Core Modules and Dependencies

| Module | Owns | Depends on |
|---|---|---|
| `configuration` | `system_settings`; shared validation contract (max passengers, window, hold TTL, cancellation policy, retention) | shared |
| `identity` | Better Auth tables, `staff_approvals`, role assignment, admin approval | configuration, audit, shared |
| `railway-data` | `stations`, `trains`, `routes`, `route_stops`, `schedules`, `seat_classes`, `coaches`, `fares`; DEMO DATA enforcement | configuration, audit, shared |
| `inventory` | `seat_inventory`, `seat_holds`, atomic hold/confirm/release, expiry cleanup | configuration, audit, shared |
| `booking` | `booking_requests` (idempotency), `bookings`, `booking_passengers`, PNR generation, orchestration | inventory, payment, ticketing, configuration, audit, shared |
| `payment` | `PaymentProvider` interface, `SimulatedProvider`, `payments` | configuration, audit, shared |
| `cancellation` | `booking_cancellations`, `seat_releases`, `refunds`, policy evaluation | inventory, payment, configuration, audit, shared |
| `ticketing` | Ticket view/print model, DEMO DATA disclaimer | configuration, shared |
| `audit` | `audit_logs` append-only writes, secret redaction | shared |

## 6. Transaction Boundaries and Consistency Rules

All transactions run through the shared `withTransaction()` helper using short PostgreSQL transactions; never hold a DB lock during payment simulation or external I/O.

| ID | Operation | Consistency mechanism | Open gates |
|---|---|---|---|
| T1 | **Create hold** | Verify config (window, passenger limit, validation); `SELECT ... FOR UPDATE` on `seat_inventory` row or conditional `UPDATE ... WHERE available_count >= :qty`; unique `idempotency_key` insert; create `bookings` (HELD), `booking_passengers`, `seat_holds` with `expires_at`; audit | K1, K3, C2, DQ1 |
| T2 | **Confirm payment (success)** | Lock `bookings` and `seat_holds`; verify hold not expired; `held_count -= qty`, `confirmed_count += qty`; generate unique PNR; `bookings.status = CONFIRMED`; `payments.status = SUCCEEDED`; audit | C3, DQ5, DQ7 |
| T3 | **Payment failure / cancellation** | Mark payment `FAILED`/`CANCELLED`; release hold once (`held_count -= qty`, `available_count += qty`); booking → `HOLD_RELEASED`; audit | C5, DQ5 |
| T4 | **Expire holds** | Lazy expiry on inventory read/write plus periodic cleanup: lock expired `seat_holds`, transition to `EXPIRED`, restore counts once; audit | DQ6 |
| T5 | **Cancel confirmed booking + release + refund** | Separate `booking_cancellations`, `seat_releases`, `refunds` rows; policy check (before departure, configured cutoff); atomic cancellation state change and seat-release scheduling; unique release per booking prevents duplicate restoration; simulated refund recorded | K2, C4, C5, DQ9 |
| T6 | **Admin inventory/schedule update** | Validate against active holds and confirmed counts; update `seat_inventory`/`schedules` with audit; no silent invalidation of confirmed bookings | C6, DQ4 |
| T7 | **Staff approval / role change** | Update `staff_approvals` + user role atomically with audit | C7, C8 |

**Idempotency:** `booking_requests.idempotency_key` is `UNIQUE`; repeated requests with the same key return the stored result (or a conflict error if payload differs) — exact replay semantics pending K3. `seat_releases` carries a unique booking/reference key so inventory can never be restored twice.

**Demo-data protection:** railway data rows carry `is_demo = true` by default; configuration prevents setting `DEMO_MODE=false` or removing DEMO DATA labeling in MVP (K4/N5).

## 7. External Integrations

| Boundary | MVP | Future extension |
|---|---|---|
| Rail data provider | Seeded fictional DEMO DATA only; no Bangladesh Railway API (D1) | `RailDataProvider` interface; authorized integration adapter added later (DQ10) |
| Payment provider | `SimulatedProvider` (success/failure/cancellation); no credentials, no gateway (D3) | Stripe / SSLCOMMERZ / MFS adapter chosen by business decision; reuse payment idempotency and webhook-style state handling |
| Email / password reset | Simulated or deferred pending C9 | `EmailProvider` interface with secrets from environment/secret store |
| Observability | Application logs with secret redaction (N4) | Optional error/telemetry service subject to privacy review (DQ11) |

## 8. Unresolved Decisions Affecting Architecture

| ID | Impact |
|---|---|
| K1, N2 | Shared validation values (gender, age) must be approved before booking validation is final |
| K2, N3, DQ9 | Determines whether seat release on cancellation is inside T5 or atomically scheduled/deferred |
| K3, DQ7 | Idempotency key origin/replay and PNR format constrain `booking_requests` and PNR generation |
| C1 | Guest vs. login-required search affects Route Handler guards |
| C2, DQ1, DQ2 | Count vs. seat-number allocation and segment vs. whole-train inventory affect `seat_inventory` key and ticket model |
| C3, DQ5 | Pre-confirmation booking reference and payment "pending/unknown" state affect booking state machine |
| C4, C5 | Cancellation cutoff/refund formula and state terminology affect `cancellation` module |
| C6, C7, C8 | Admin edit guardrails and staff/admin scopes affect T6/T7 authorization |
| C9, DQ10, DQ11 | Reset delivery, integration boundary, and legal/privacy obligations |
