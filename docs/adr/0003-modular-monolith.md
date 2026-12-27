# ADR-0003: Modular monolith architecture

- Status: **Proposed (pending approval)**
- Date: 2026-12-28
- Deciders: pending

## Context

`docs/architecture/SYSTEM_ARCHITECTURE.md` §3 defines a modular monolith: a single Next.js application with thin Route Handlers, framework-independent module services, and a shared kernel. `docs/architecture/TECH_STACK_DECISIONS.md` §19 explicitly excludes a separate microservice backend and ORM-heavy abstraction layers; the booking core must be testable without HTTP/UI dependencies.

## Options

1. **Modular monolith** (recommended).
2. **Microservices** (separate services per module/domain).
3. **Service-oriented monolith** with separate deployable services.

## Decision

Adopt the **modular monolith** architecture: one Next.js 16 App Router application; `src/modules/*` (identity, railway-data, inventory, booking, payment, cancellation, ticketing, configuration, audit) with dependency rules (e.g., `booking → inventory, payment, ticketing, configuration, audit`); no module writes another module's tables directly; all business logic in plain TypeScript service modules independent of Next.js so it can be tested with Vitest.

## Consequences

- Pros: single deployment, simpler operations, simpler transaction boundaries, no network hop between modules.
- Cons: coarse scaling if a single module needs horizontal scale; future integration (e.g., authorized rail data adapter, DQ10) is added behind small provider interfaces without rewriting booking logic.

See `docs/architecture/SYSTEM_ARCHITECTURE.md` §3 and §5.
