# APP_DESIGN_PROMPTS — Step-by-Step Design Prompts

This file contains a step-by-step set of design prompts for the Railway Ticket Booking Platform. Each step points to the approved documentation that grounds it. Use these prompts to drive the design work; where an open decision (see `docs/planning/OPEN_QUESTIONS.md`) is referenced, the design must not invent a value.

## Step 1 — Confirm the approved scope and MVP boundaries

Prompt: "What is in and out of MVP?"
Grounding: `docs/planning/PROJECT_SPECIFICATION.md` §8 (MVP scope / out of scope) and `docs/planning/OPEN_QUESTIONS.md` §5.

## Step 2 — Confirm the target users and roles

Prompt: "Who are the users, and what may each do?"
Grounding: `docs/planning/PROJECT_SPECIFICATION.md` §4 (Passenger, Staff, Admin) and `docs/architecture/SYSTEM_ARCHITECTURE.md` §4 (roles and gates).

## Step 3 — Confirm the design principles

Prompt: "Which architecture, security, and quality principles apply?"
Grounding: `docs/architecture/SYSTEM_ARCHITECTURE.md` §1–§3 (modular monolith, route-handler pattern, no module writes another module's tables) and `AGENTS.md`.

## Step 4 — Map the user journeys to design tasks

Prompt: "For each journey J1–J9, list the screens, API calls, state transitions, and acceptance checks."
Grounding: `docs/planning/PROJECT_SPECIFICATION.md` §9 (J1–J9).

## Step 5 — Define the information architecture (sitemap)

Prompt: "Which route groups and pages exist?"
Grounding: `docs/architecture/SYSTEM_ARCHITECTURE.md` §3 (`src/app` route groups: `(public)/search`, `(auth)/login`, `(auth)/register`, `(auth)/reset-password`, `(passenger)/bookings`, `(passenger)/tickets/[pnr]`, `(staff)/schedules`, `(staff)/bookings/assist`, `(admin)/users`, `(admin)/railway-data`, `(admin)/inventory`, `(admin)/bookings`, `(admin)/settings`, `(admin)/audit`) and `docs/ui-ux/UI_UX_SPECIFICATION.md`.

## Step 6 — Design the UI components and their accessibility contract

Prompt: "For each component (Button, ConfirmDialog, Field, SelectField, DateField, NumberField, JourneyCard, CoachOptionCard, PassengerFormRow, StatusBadge, DataTable, DemoDataBanner, ticket document), state its purpose, props, and WCAG criteria."
Grounding: `docs/ui-ux/UI_UX_SPECIFICATION.md` §component table and `docs/ui-ux/ACCESSIBILITY_STANDARDS.md`.

## Step 7 — Design the API surface

Prompt: "List every endpoint, method, path, auth requirement, request/response envelope, error codes, and idempotency behavior."
Grounding: `docs/api/API_SPECIFICATION.md` (envelope, authz, idempotency, holds, payments, cancellation) and `docs/security/SECURITY_AND_THREAT_MODEL.md` (rate limiting, redaction, RBAC).

## Step 8 — Design the data model and constraints

Prompt: "List every entity, column, key, constraint, and index; call out anything that is only a proposal pending an open decision."
Grounding: `docs/database/DATABASE_DESIGN.md` (§1 ER, §2 entity definitions, §3 constraints and indexes) and `docs/architecture/BOOKING_RELIABILITY.md` (invariants I1–I6).

## Step 9 — Design the business rules and configuration

Prompt: "List every configurable setting (defaults, bounds) and the validation rule set; flag which values are pending approval."
Grounding: `docs/planning/PROJECT_SPECIFICATION.md` §6 (configurable settings catalogue) and `docs/planning/OPEN_QUESTIONS.md`.

## Step 10 — Design reliability, observability, and disaster recovery

Prompt: "For booking holds, confirmation, failure recovery, cancellation, refunds, logging, redaction, backup/restore, and migration rollback, state the required mechanisms and open items."
Grounding: `docs/architecture/BOOKING_RELIABILITY.md`, `docs/architecture/STATE_MACHINES.md`, `docs/operations/OBSERVABILITY.md`, `docs/operations/DATA_RECOVERY.md`.

## Step 11 — Design the test and performance validation plan

Prompt: "List the required test types (unit, integration, concurrency, idempotency, E2E, accessibility, DR drill) and the measurable performance targets."
Grounding: `docs/testing/TESTING_STRATEGY.md`, `docs/testing/PERFORMANCE_PLAN.md`.

## Step 12 — Resolve the open decisions

Prompt: "List every open decision ID (K1–K5, K11, C1–C9, DQ1–DQ11) and state what must be decided before implementation."
Grounding: `docs/planning/OPEN_QUESTIONS.md` and the approval gates in its §2.
