# APP_DESIGN_PROMPTS — Step-by-Step Design Prompts

**Status:** Aligned with the actual project stack (user decision, 2027-01-01): **Next.js 16 App Router frontend** (`web/apps/web`), **Express.js 5 + TypeScript REST API backend** (`api/src`), **MongoDB Native Driver** (`.env` `DATABASE_URL`), backend **modular monolith**. `docs/architecture/SYSTEM_ARCHITECTURE.md` is aligned with this stack; earlier PostgreSQL / Next.js-Route-Handler documents (`TECH_STACK_DECISIONS.md`, `DATABASE_DESIGN.md`, `BOOKING_RELIABILITY.md`, `STATE_MACHINES.md`, `DATA_RECOVERY.md`, `API_SPECIFICATION.md`, ADR-0001–0004) are **pending alignment** and preserved where compatible.

Use these prompts in order to drive design work. Each step gives the prompt, its grounding, and the deliverable. Where an open decision is referenced, **do not invent a value** — record it as an open decision (`docs/planning/OPEN_QUESTIONS.md`).

---

## Step 1 — Confirm the approved scope and MVP boundaries

Prompt: "What is in and out of MVP (DEMO DATA simulation only, no real payments, no official rail data)?"
Grounding: `docs/planning/PROJECT_SPECIFICATION.md` §8; `docs/planning/OPEN_QUESTIONS.md` §5.
Deliverable: scope checklist + explicit out-of-scope list.

## Step 2 — Confirm users and roles

Prompt: "Who are the users (Passenger, Staff, Admin), what may each do, and which permissions are still gated?"
Grounding: `docs/planning/PROJECT_SPECIFICATION.md` §4; `docs/architecture/SYSTEM_ARCHITECTURE.md` §4.
Deliverable: role-permission matrix, with C1/C7/C8 marked open.

## Step 3 — Confirm the actual stack and workspace layout

Prompt: "Where does each part of the application live, and how is it started?"
Grounding: `docs/architecture/SYSTEM_ARCHITECTURE.md` §1, §3; `api/package.json`; `web/package.json`.
Deliverable: layout diagram — root `api/` (Express + MongoDB, `npm run dev` = `tsx watch src/server.ts`), `web/` (nested workspace, `npm run dev` = `npm run dev -w apps/web`, plain npm scripts, no Turborepo task runner), `docs/`, `db/migrations/` and `scripts/migrate.js` (archived, inactive with MongoDB).

## Step 4 — Map user journeys to frontend + backend work

Prompt: "For each journey J1–J9, list the UI screens, Express API calls, MongoDB operations, state transitions, and acceptance checks."
Grounding: `docs/planning/PROJECT_SPECIFICATION.md` §9; `docs/architecture/SYSTEM_ARCHITECTURE.md` §6 (T1–T7).
Deliverable: journey-to-endpoint-to-collection table.

## Step 5 — Define the frontend information architecture

Prompt: "Which pages and route groups exist in `web/apps/web/app`?"
Grounding: `docs/architecture/SYSTEM_ARCHITECTURE.md` §3; `docs/ui-ux/UI_UX_SPECIFICATION.md` §2.
Deliverable: sitemap using route groups `(public)/search`, `(auth)/login, register, reset-password`, `(passenger)/bookings, tickets/[pnr]`, `(staff)/schedules, bookings/assist`, `(admin)/users, railway-data, inventory, bookings, settings, audit`, with C1/C7 noted as gates.

## Step 6 — Design UI components and their accessibility contract

Prompt: "For each component (Button, ConfirmDialog, Field, SelectField, DateField, NumberField, JourneyCard, CoachOptionCard, PassengerFormRow, StatusBadge, DataTable, DemoDataBanner, ticket document), state its purpose, props, and WCAG criteria."
Grounding: `docs/ui-ux/UI_UX_SPECIFICATION.md` (component table); `docs/ui-ux/ACCESSIBILITY_STANDARDS.md` (WCAG 2.2 AA target; 2.1 AA in approved spec — confirm target).
Deliverable: component contract table + verification plan (automated axe + manual keyboard/screen reader).

## Step 7 — Design the Express REST API surface

Prompt: "List every endpoint, method, path under `/api/v1`, auth requirement, request/response envelope, error code, CORS/CSRF policy, rate limit, and idempotency behavior."
Grounding: `docs/architecture/SYSTEM_ARCHITECTURE.md` §2, §4; `docs/api/API_SPECIFICATION.md` (envelope/authz/idempotency/cancellation — note `/api` and Better Auth sections are pending alignment); `docs/security/SECURITY_AND_THREAT_MODEL.md`.
Deliverable: endpoint contract table; note existing routes `/api/v1/trains`, `/api/v1/payment`, `/api/v1/availability`.

## Step 8 — Design MongoDB collections, indexes, and constraints

Prompt: "Define every collection (document shape, types, defaults), unique/partial indexes, and validation rules; call out which are proposals pending open decisions."
Grounding: `api/src/modules/{train,payment}/*.model.ts` (existing `trains`, `payments`); `docs/architecture/SYSTEM_ARCHITECTURE.md` §5, §6; `docs/database/DATABASE_DESIGN.md` (relational design — pending alignment, use only for domain concepts).
Deliverable: collection schemas + index plan (unique `idempotency_key`, unique `pnr`, unique `provider_reference`, unique seat-release per booking); mark MongoDB concurrency strategy as an open decision (§8 of SYSTEM_ARCHITECTURE).

## Step 9 — Design backend module boundaries and dependencies

Prompt: "For each module under `api/src/modules/*`, list its owned collections, exported service functions, and allowed dependencies."
Grounding: `docs/architecture/SYSTEM_ARCHITECTURE.md` §3 (dependency rules), §5 (module ownership).
Deliverable: module dependency diagram; enforce "no module writes another module's collections directly".

## Step 10 — Design business rules and shared configuration

Prompt: "List every configurable setting (defaults and bounds) and the single shared validation rule set consumed by frontend and backend; flag values pending approval."
Grounding: `docs/planning/PROJECT_SPECIFICATION.md` §6; `docs/architecture/SYSTEM_ARCHITECTURE.md` §2, §5 (`configuration` module + `/api/v1/config/validation`).
Deliverable: settings catalogue + validation contract (K1/K11/N2 values not invented).

## Step 11 — Design booking, payment, and cancellation reliability

Prompt: "For T1–T7 and invariants I1–I6, state the MongoDB atomic mechanism, idempotency replay behavior, hold-expiry cleanup, and state transitions; mark open decisions."
Grounding: `docs/architecture/SYSTEM_ARCHITECTURE.md` §6; `docs/architecture/BOOKING_RELIABILITY.md`, `docs/architecture/STATE_MACHINES.md` (conceptual invariants; PostgreSQL mechanics superseded).
Deliverable: state machines + atomicity/idempotency design; open: auth/session mechanism, concurrency strategy, DQ5 `UNKNOWN`, K2/DQ9 release timing.

## Step 12 — Design authentication, RBAC, and redaction

Prompt: "How are sessions, password hashing/reset, `requireRole()`, ownership checks, rate limits, and log redaction implemented on Express + MongoDB?"
Grounding: `docs/planning/PROJECT_SPECIFICATION.md` D5/D6/FR-9/FR-10; `docs/architecture/SYSTEM_ARCHITECTURE.md` §4; `docs/security/SECURITY_AND_THREAT_MODEL.md`; `docs/operations/OBSERVABILITY.md`.
Deliverable: session mechanism decision + RBAC/redaction checklist; never log passwords, tokens, `Idempotency-Key`, or payment secrets.

## Step 13 — Design observability, backup/recovery, and deployment

Prompt: "What structured logs, metrics, alerts, MongoDB backup/restore drills, and deployment topology are required for Express + MongoDB?"
Grounding: `docs/operations/OBSERVABILITY.md`, `docs/operations/DATA_RECOVERY.md`, `docs/operations/OPERATIONS_GUIDE.md`, `docs/deployment/PRODUCTION_GUIDE.md` (Fly.io/PostgreSQL parts pending alignment).
Deliverable: logging/metrics spec + backup/restore checklist; deployment topology marked open.

## Step 14 — Design tests and performance validation

Prompt: "List unit, integration (test MongoDB), concurrency (50–100 users, J8), idempotency replay, E2E, accessibility, and backup-drill tests, plus measurable targets."
Grounding: `docs/testing/TESTING_STRATEGY.md`, `docs/testing/PERFORMANCE_PLAN.md` (PostgreSQL test DB parts pending alignment).
Deliverable: test matrix + performance targets (<500 ms normal API, zero over-allocation).

## Step 15 — Resolve the open decisions

Prompt: "List every open decision ID (K1–K5, K11, C1–C9, DQ1–DQ11) and the stack-dependent decisions (session/auth mechanism, MongoDB concurrency/index strategy, deployment topology); state what must be decided before coding."
Grounding: `docs/planning/OPEN_QUESTIONS.md` §2 (approval gates); `docs/architecture/SYSTEM_ARCHITECTURE.md` §8.
Deliverable: signed-off decision register; no invented values.
