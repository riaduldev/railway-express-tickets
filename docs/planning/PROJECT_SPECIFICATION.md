# PROJECT_SPECIFICATION.md — Railway Ticket Booking Platform

**Status:** Draft for approval. MVP **simulation** using fictional DEMO DATA; not an official Bangladesh Railway system. Stack and tooling are decided separately.

## 1. Verified Facts and Approved Decisions

**Repository facts:** Folder `railway-express-tickets` contains only `AGENTS.md` (greenfield). `AGENTS.md` requires: inspect before modifying; follow approved documentation; beginner-readable maintainable code; security-first; minimal dependencies and focused changes; validation/testing; no invented requirements or secrets; no destructive actions without approval.

**Approved MVP decisions (user-provided, D1–D8):**
- **D1 Data authority:** Seeded sample railway data; admin manages trains, stations, routes, schedules, fares, inventory; no Bangladesh Railway API integration; architecture extensible for future authorized integrations.
- **D2 Booking rules:** Inventory by train, travel date, coach, seat class; max 4 passengers/booking (configurable); 30-day window (configurable); passenger fields name, age, gender; 10-minute hold; confirm seats only after successful payment; prevent duplicate bookings and double seat allocation.
- **D3 Payments & fulfilment:** Simulated payments (success, failure, cancellation); unique PNR after confirmation; ticket viewing and printing; no real gateway.
- **D4 Cancellation & refunds:** Admin-configurable cancellation policy; cancellation before departure only; simulated refunds; track cancellation and refund status; no ticket modification.
- **D5 Authentication:** Email/password, secure hashing and password reset, secure sessions, backend authorization; MFA out of MVP.
- **D6 Roles:** Passenger, Staff (admin-approved, assigned schedules and booking assistance), Admin (users, railway data, inventory, bookings, settings); RBAC; audit administrative actions.
- **D7 Non-functional:** 100–500 simulated users; 50–100 concurrent; <500ms normal API; WCAG 2.1 AA; validation, rate limiting, audit logging, secure data handling; no concurrent seat conflicts; configurable retention.
- **D8 Stack:** Not selected or assumed.

**Additional approved resolutions (N1–N5):**
- **N1 Duplicate detection:** Unique idempotency key per booking request; repeated requests with the same key must not create duplicate bookings; do not reject solely on matching passenger names or journey details; broader duplicate policy configurable and pending approval.
- **N2 Gender/age validation:** No invented allowed gender values or age limits; configurable rules pending business approval; frontend and backend use the same rules.
- **N3 Cancellation/restoration:** Restore seats only when permitted by configured policy; separate booking cancellation, seat release, and refund states; prevent duplicate restoration; atomic cancellation and inventory updates; configurable seat release timing.
- **N4 Audit/privacy/a11y:** 12-month proposed audit-log retention default (approval pending); minimize passenger data; never log passwords, tokens, or payment secrets; document deletion/anonymization workflows; WCAG 2.1 AA with automated checks plus manual keyboard/screen-reader testing; legal retention pending verification.
- **N5 Seed data:** Developer-created fictional data labeled DEMO DATA; never presented as official Bangladesh Railway schedules/fares/train numbers; project-owner approval before finalizing seed data; prevent demo data from being treated as production railway data.

## 2. Technical vs. Business-Policy Decisions

| Technical (engineering decides, within constraints) | Business policy (explicit approval required) |
|---|---|
| Idempotency key handling, atomic transactions, concurrency/locking approach, shared validation config mechanism, audit logging mechanics, accessibility testing tooling, data-separation layer for future integrations, rate-limiting and session mechanics | Gender values and age limits (N2); broader duplicate-booking policy (N1); cancellation cutoff, refund calculation, seat release timing (D4/N3); 12-month audit retention default and legal retention (N4); final DEMO DATA content (N5); configured defaults/bounds for 4 passengers, 30 days, 10 minutes; passenger/staff/admin permission boundaries; PNR format and ticket content; timezone |

## 3. Problem, Objectives, Stakeholders

**Problem:** Provide a controlled, clearly simulated railway booking experience backed by fictional data and configurable rules, without claiming official rail authority, handling real money, or inventing railway/legal policies.

**Objectives:** Accurate search of DEMO DATA; idempotent, conflict-free holds and confirmation; transparent simulated payment, cancellation, and refund states; role-scoped access with auditability; business rules configurable rather than hardcoded; maintainable foundation for future authorized integrations.

**Stakeholders:** Passengers, Staff, Admin, Maintainers, Project Owner (policy/seed approval), Legal/Privacy reviewer.

## 4. User Roles and Permissions *(C1, C7, C8 unresolved)*

- **Passenger (authenticated):** Search, create booking with 1–4 passengers, simulated payment, view own ticket history and printable tickets, cancel own eligible bookings, view refund status.
- **Staff (admin-approved):** Manage assigned schedules; assist with bookings within approved scope (scope pending C7). Inactive until approved.
- **Admin:** Manage users and staff approval, railway data, inventory, bookings, system settings, audit logs (override bounds pending C8). Cannot remove the DEMO DATA designation in MVP (N5/K4); destructive actions require explicit approval per `AGENTS.md`.

All authorization is enforced server-side on every protected API. Guest search access is pending C1.

## 5. Functional Requirements

- **FR-1 Seeded DEMO DATA (D1, N5):** Developer-created fictional stations, trains, routes, schedules, fares, and inventory. Every user-facing view, ticket, and export labels data as **DEMO DATA** with a non-official disclaimer. No fictional train numbers, schedules, or fares presented as Bangladesh Railway information. Project-owner approval required before finalizing seed data. Data access separated from business logic/UI for future authorized integrations.
- **FR-2 Journey search (D1, D2):** Search DEMO DATA by origin, destination, date, passenger count; display schedule, coach/class availability, and fare. Clear invalid/empty states; no invented results. Access per C1.
- **FR-3 Configurable booking validation (D2, N2):** Enforce configurable max passengers (default 4) and booking window (default 30 days). Passenger fields: name, age, gender. Gender allowed values and age limits come from a single configurable rule set pending business approval — no invented values — and frontend and backend use that same rule set.
- **FR-4 Idempotency, holds, and allocation (D2, N1, N3):** Every booking request carries a unique idempotency key; repeated requests with the same key do not create duplicate bookings. Never reject solely on matching passenger names or journey details; broader duplicate policy is configurable and pending approval. Atomically hold seats for a configurable duration (default 10 minutes), preventing over-allocation and double seat allocation; release holds on expiry, payment failure, or payment cancellation; confirm inventory only after successful simulated payment. *(C2, C3, K3)*
- **FR-5 Simulated payment (D3):** Success, failure, and cancellation outcomes; no real gateway, credentials, or money movement.
- **FR-6 Confirmation & PNR (D3):** Unique PNR/booking reference generated after successful confirmation; format not invented. *(C3)*
- **FR-7 Ticket viewing & printing (D3, N5):** Confirmed passengers view and print their ticket with DEMO DATA / non-official notice, PNR, journey, and passenger details. *(C2)*
- **FR-8 Cancellation, seat release & refund (D4, N3):** Separate states for booking cancellation, seat release, and refund. Cancellation permitted only before departure and under the configured policy; no cancellation after departure. Restore seats only when cancellation is permitted, preventing duplicate inventory restoration. Cancellation state change and inventory update/release scheduling are atomic, with seat release timing configurable. Simulated refund with tracked status. Pre-payment hold release is a separate flow (FR-4), not a ticket cancellation or refund. *(K2, K8)*
- **FR-9 Authentication & sessions (D5):** Email/password registration/login, salted secure hashing, secure password reset, secure sessions, logout. MFA out of MVP. *(C9)*
- **FR-10 RBAC, approval & audit (D6, N4):** Backend authorization, admin approval for staff accounts, audit of administrative actions. Proposed audit-log retention default: 12 months (approval pending, configurable). Never log passwords, tokens, or payment secrets; minimize passenger data. Document deletion and anonymization workflows; legal retention pending verification.
- **FR-11 Safety & performance controls (D7):** Server-side input validation, rate limiting, safe error handling, secure data handling, concurrency-safe inventory updates.
- **FR-12 Accessibility (D7, N4):** Target WCAG 2.1 AA with automated accessibility checks and manual keyboard/screen-reader testing.
- **FR-13 Configuration (D2, D4, D7, N1–N4):** All business rules and retention settings configurable with documented defaults; no hardcoded policy values.

## 6. Configurable Settings Catalogue *(Proposed defaults — not hardcoded policy)*

| Setting | Proposed default | Approval status |
|---|---|---|
| Max passengers per booking | 4 | Approved default; bounds pending (K11) |
| Booking window | 30 days | Approved default; bounds pending (K11) |
| Seat hold duration | 10 minutes | Approved default; bounds pending (K11) |
| Idempotency replay semantics & broader duplicate policy | None invented | Technical rules + policy pending (N1, K3) |
| Gender allowed values & age limits | None invented | Pending business approval (N2, K1) |
| Cancellation cutoff, refund calculation, seat release timing | Admin-configured | Pending business approval (D4, N3) |
| Audit-log retention | 12 months | Proposed; approval + legal verification pending (N4) |
| Passenger data retention / deletion & anonymization | Configurable | Pending legal/privacy verification (N4) |
| Rate limits, session/reset token lifetimes, timezone | TBD | Pending technical/business decision |

## 7. Non-Functional Requirements

- **Scale/performance:** 100–500 simulated users; 50–100 concurrent users; normal API <500ms; zero concurrent seat allocation conflicts. Load-test method TBD with chosen stack.
- **Security & privacy:** Salted hashing, secure sessions, backend RBAC, consistent frontend/backend validation, parameterized data access, rate limiting, least privilege, secrets via env/secret store with placeholders only, transport encryption, no secrets or sensitive data in logs/errors, data minimization.
- **Accessibility:** WCAG 2.1 AA; automated checks plus manual keyboard/screen-reader testing, with results reported.
- **Maintainability:** Beginner-readable focused modules, minimal dependencies, tests covering idempotency, holds/concurrency, payment, cancellation/seat release/refund states, and authorization.
- **Simulation integrity:** Non-removable DEMO DATA labeling; no official railway or payment claims; legal/privacy review pending.

## 8. MVP Scope and Out of Scope

**In MVP:** Approved DEMO DATA (pending owner sign-off), admin data maintenance, auth/reset/sessions, search, configurable booking rules, idempotent requests, atomic timed holds, conflict-free allocation, simulated payments, unique PNR, ticket view/print, separate cancellation/seat release/refund states with simulated refunds, RBAC and staff approval, audit logging, rate limiting, validation, configurable settings, accessibility verification.

**Out of scope:** Official Bangladesh Railway API/data or policies; real payment gateway; ticket modification; MFA; broader duplicate-booking business policy until approved; seat-number selection (pending C2); multi-leg journeys, waitlists, notifications, analytics; production railway use.

## 9. User Journeys and Acceptance Criteria

**J1 — Search DEMO DATA:** Valid criteria return matching DEMO DATA journeys with DEMO DATA notice; invalid/empty inputs show clear feedback; no invented results. Access per C1.

**J2 — Auth & password reset:** Valid registration stores salted hash and establishes session; no plaintext secrets stored/logged; secure reset invalidates prior sessions without account enumeration. Delivery channel pending C9.

**J3 — Idempotent booking, hold & successful payment:** Authenticated passenger submits valid data within configured limits; seats are held atomically; repeated request with the same idempotency key produces no second booking or hold; matching names/journey details alone never cause rejection. On simulated payment success, inventory is confirmed, unique PNR issued, and ticket viewable/printable. *(K1, K3, C2, C3)*

**J4 — Hold expiry, payment failure, or payment cancellation:** Held inventory is released, no PNR issued, clear retry message; idempotent replay after expiry cannot resurrect seats.

**J5 — Ticket cancellation, seat release & simulated refund:** Given a confirmed booking permitted by configured policy before departure, cancellation records separate cancellation, seat release, and refund states; seats are restored only when permitted, without duplication, atomically with the cancellation state change (or atomic scheduling when release timing is deferred); simulated refund status tracked. No cancellation after departure; no double restoration on repeated requests. *(K2)*

**J6 — Ticket history & printing:** Only own bookings listed; printable ticket carries DEMO DATA notice; another user's PNR is denied without data leakage.

**J7 — Admin/Staff governance:** Admin changes to DEMO DATA are validated and audited, do not violate active holds or confirmed capacity, and cannot remove DEMO DATA designation. Unapproved staff accounts cannot log in or act; approval is audited. *(C6, C7, C8)*

**J8 — Concurrency:** 50–100 concurrent users competing for limited seats never exceed inventory or duplicate PNRs; normal requests stay under 500ms.

**J9 — Audit, privacy & accessibility:** Administrative actions are audited with configurable retention (12-month proposed default) and no passwords, tokens, or payment secrets logged; deletion/anonymization workflows are documented and pending legal verification; automated accessibility checks pass and manual keyboard/screen-reader testing is recorded for WCAG 2.1 AA.

## 10. Assumptions, Constraints, and Unresolved Decisions

**Assumptions (unverified):** Greenfield project; no existing code, DB, or approved stack; simulated users are load/test users, not real customers; fares are uniform per passenger unless approved otherwise; passenger email comes from the account; role permissions follow D6 subject to pending scopes.

**Constraints:** No official railway policies, fares, train numbers, or legal requirements invented; no real API or payment gateway; business rules configurable; no secrets or hardcoded policies; `AGENTS.md` rules apply; stack not selected here; no implementation before approvals.

**Unresolved decisions register:**

| ID | Decision | Approval owner |
|---|---|---|
| K1 | Gender values, age limits, and whether booking launch is gated until approved | Business/Product Owner |
| K2 | Atomic cancellation + deferred seat release model | Engineering Lead + Business |
| K3 | Idempotency key origin, replay semantics, and broader duplicate policy | Engineering Lead (technical) / Business (policy) |
| K4 | Final DEMO DATA content and non-removable labeling | Project Owner |
| K5 | Legal retention requirements, deletion/anonymization policy, 12-month audit default approval | Legal/Privacy Reviewer + Project Owner |
| C1 | Guest vs. login-required search | Business/Product Owner |
| C2 | Capacity-count vs. seat-number allocation; printable ticket content | Business + Engineering |
| C3 | Booking state model, pre-confirmation reference, PNR timing | Business + Engineering |
| C4 | Cancellation cutoff and refund calculation rules | Business/Product Owner |
| C5 | Hold-release / cancellation / refund terminology and states | Product Owner + Engineering |
| C6 | Admin inventory edit guardrails during active holds | Engineering Lead + Admin |
| C7 | Staff booking-assistance scope and schedule assignment | Project Owner |
| C8 | Admin booking management/override bounds | Project Owner |
| C9 | Password reset delivery channel and token lifetime | Engineering Lead + Product Owner |
| K11 | Bounds for 4-passenger / 30-day / 10-minute defaults; departure/cutoff timezone | Business/Product Owner |
| — | Technology stack, tooling, load/accessibility test tools | Separate architecture decision |

## 11. Conflicts with Existing Requirements

| ID | Conflict / tension | Status |
|---|---|---|
| K1 | D2 requires name, age, gender, but N2 forbids inventing gender values or age limits — blocks final booking validation | Unresolved; business approval required |
| K2 | N3 requires both atomic cancellation + inventory updates and configurable seat release timing — deferred release cannot share the cancellation transaction | Unresolved; technical + business decision |
| K3 | D2 "prevent duplicate bookings" narrowed by N1 to idempotency-key-only automatic rejection; broader policy pending | Partially resolved; key origin/replay semantics open |
| K4 | D1 admin railway data management vs. N5 DEMO DATA protection — admin could remove labeling or add real-looking data | Unresolved; enforce non-removable label |
| K5 | N4 deletion/anonymization workflows vs. pending legal retention verification | Unresolved; workflows documented as configurable only |
| C1 | Earlier draft allowed guest search; D6 role list names only Passenger, Staff, Admin | Unresolved |
| C2 | D2 count-based inventory (train/date/coach/class) vs. "double seat allocation" and printable tickets | Unresolved |
| C3 | D2 10-minute hold + payment-before-confirmation vs. D3 PNR generated only after confirmation | Unresolved |
| C4 | D4 "allow cancellation before departure" vs. admin-configurable policy | Unresolved |
| C5 | "Cancellation" used for both payment cancellation (D3) and ticket cancellation (D4) | Unresolved terminology |
| C6–C9 | Admin inventory edits during holds; staff booking-assistance scope; admin booking override scope; password reset delivery | Unresolved |
| K11 | Stated fixed numbers (4, 30 days, 10 minutes) vs. configurable-rules constraint; timezone undefined | Unresolved |
