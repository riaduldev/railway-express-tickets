# TECH_STACK_DECISIONS.md — Recommended MVP Stack

**Status:** Recommendation for approval. No packages installed, no application code modified. Sources are current official documentation checked 2026-12-27. This document is a technology decision only; business-policy blockers in `docs/planning/OPEN_QUESTIONS.md` still apply.

## 1. Decision Summary (Recommended Stack)

| Layer | Recommendation | Primary reason |
|---|---|---|
| Language | **TypeScript (strict)** | Shared types across frontend/backend; catches validation and state mistakes early |
| App framework | **Next.js 16 (App Router + Route Handlers)** | One maintainable full-stack codebase for UI, RBAC-protected APIs, and printable tickets |
| Database | **PostgreSQL (current supported major, 19)** | Strong relational constraints and transactional row locking for seat inventory |
| Auth | **Better Auth with database-backed sessions (PostgreSQL)** | Built-in email/password, hashing, reset, session revocation, rate limiting; avoids hand-rolled auth |
| Payments | **Simulated payment service behind a provider interface (no gateway in MVP)** | D3 requires simulated success/failure/cancellation with no real money or gateway |
| Local runtime | **Node.js 20.9+ and Docker Compose for PostgreSQL** | Matches Next.js 16 minimum requirement; reproducible local DB |
| Hosting | **Fly.io: long-lived Node app + Managed PostgreSQL on private network** | Stable DB connections for short, lock-based transactions; predictable small-scale cost |
| Testing | **Vitest (unit/integration) + Playwright (E2E and automated accessibility checks)** | Tests real transaction/concurrency behavior and WCAG 2.1 AA UI flows |
| CI/CD | **GitHub Actions (typecheck, lint, test, build, migration check → deploy)** | Standard automated verification before release |

**Deliberately excluded from MVP:** caching/queues (e.g., Redis), real payment gateway, separate microservice backend, ORM-heavy abstraction layers. Add only when measured need arises (`AGENTS.md`: minimal dependencies).

## 2. Source Base (Official Documentation, 2026-12-27)

| Topic | Official source | Verified detail |
|---|---|---|
| Next.js | [Installation](https://nextjs.org/docs/app/getting-started/installation), [Upgrade to v16](https://nextjs.org/docs/app/guides/upgrading/version-16), [Dec 2026 security release](https://nextjs.org/blog/december-2026-security-release) | Node.js 20.9+, TypeScript 5.1+ minimum; v16.5.2 Active LTS with Dec 2026 security updates; fast release cadence |
| Express | [Version support](https://expressjs.com/en/support), [v5 API](https://expressjs.com/en/5x/api/) | v5.x ACTIVE, Node.js 18+; minimalist unopinionated framework |
| PostgreSQL | [Versioning policy](https://www.postgresql.org/support/versioning/), [13.2 Transaction Isolation](https://www.postgresql.org/docs/current/transaction-iso.html), [13.4 Application-level consistency](https://www.postgresql.org/docs/current/applevel-consistency.html), [13.3 Explicit Locking](https://www.postgresql.org/docs/current/explicit-locking.html) | PostgreSQL 19 released 19 Nov 2026 (19/18/17/16/15 supported); `SERIALIZABLE` with automatic retry on serialization failure, or `SELECT FOR UPDATE` plus actual row updates to enforce invariants |
| MongoDB | [MongoDB 9.0 announcements](https://mongodb.com/products/updates/mongodb-9-0-is-now-available), [Transactions](https://www.mongodb.com/docs/manual/core/transactions) | 9.0 GA 29 Sep 2026 (9.0.9 Dec 2026); multi-document ACID transactions supported with read/write concern and driver retries, but requires replica set and careful retry/error handling |
| Better Auth | [Introduction](https://better-auth.com/docs/introduction), [Session management](https://better-auth.com/docs/concepts/session-management), [Security](https://better-auth.com/docs/reference/security), [Email & Password](https://better-auth.com/docs/authentication/email-password), [PostgreSQL adapter](https://better-auth.com/docs/adapters/postgresql) | Framework-agnostic TS auth; cookie-based DB sessions (7-day default, revocable), built-in rate limiting; `cookieCache` can delay revocation on other devices — disable or use short `maxAge` for sensitive operations |
| Stripe (future reference) | [Payment Intents](https://docs.stripe.com/payments/payment-intents), [Idempotent requests](https://docs.stripe.com/api/idempotent_requests), [Webhooks](https://docs.stripe.com/webhooks) | Idempotency keys on POSTs, webhook event handling, PaymentIntents flow; international card focus |
| SSLCOMMERZ (future Bangladesh option) | [v4 API](https://developer.sslcommerz.com/doc/v4), [Order Query](https://developer.sslcommerz.com/doc/v4/order-query.html) | Session create, IPN, and order-validation/query APIs for Bangladesh payment channels |
| Fly.io | [Managed Postgres](https://fly.io/docs/postgres), [Create & connect](https://fly.io/docs/postgres/create-and-connect), [Deploy a Next.js App](https://fly.io/docs/js/frameworks/nextjs) | Managed Postgres on private network; Starter tier 2 shared vCPUs / 2GB RAM; Next.js deployment supported |
| Vercel (alternative) | [Next.js on Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs), [Fluid compute](https://vercel.com/docs/fluid-compute), [Postgres](https://vercel.com/docs/postgres) | Native Next.js deployment, Fluid Compute, Marketplace Postgres; serverless connection handling needs care |
| Testing | [Vitest](https://vitest.dev/), [Playwright](https://playwright.dev/) | Vitest 4 (unit/integration, browser provider integration); Playwright for E2E and accessibility checks |

## 3. Option Comparison

### 3.1 Next.js + TypeScript vs. Express.js (or alternatives)

| Criterion | Next.js 16 + TS (Recommended) | Express 5 + TS (Alternative) |
|---|---|---|
| Structure | One codebase for UI + Route Handlers; server-rendered search and printable ticket pages | Separate API and frontend (or manual static serving), more wiring |
| Security | Server-side Route Handlers enforce RBAC; React minimizes XSS when used idiomatically; careful cookie/CSRF setup required | Minimal by default; security middleware composed manually |
| Transaction safety | Equivalent if booking logic lives in framework-independent TypeScript services with DB transactions | Equivalent; long-lived process simplifies DB connection pooling |
| Maintainability | Beginner-friendly conventions, strong TS types, clear file structure | Very small surface, but more architectural decisions for beginners |
| Cost/ops | Single deployment; version cadence requires pinning LTS and applying security patches | Single Node process + separate frontend deploy or static host |
| Trade-off | Fast Next.js release cadence and serverless-style pitfalls if deployed on serverless without connection pooling | More boilerplate (CORS, sessions, separate UI build) for the same functionality |

**Decision:** Next.js 16 + TypeScript. Keep all booking/payment/cancellation logic in plain, testable service modules independent of Next.js so the core is portable if the UI framework changes.

### 3.2 PostgreSQL vs. MongoDB

| Criterion | PostgreSQL 19 (Recommended) | MongoDB 9 |
|---|---|---|
| Data fit | Relational stations, routes, stops, schedules, coaches, inventory, bookings, audit logs | Flexible documents; embedded data reduces joins |
| Transaction safety | Mature MVCC; `SERIALIZABLE` or `SELECT FOR UPDATE`; declarative UNIQUE, CHECK, FK, and partial unique indexes enforce invariants in the DB | Multi-document ACID transactions exist, but invariants need application-managed conditional updates plus careful retry handling; no declarative cross-document FK constraints |
| Concurrent seat holds | Atomic conditional `UPDATE` on inventory row(s) inside a short transaction; unique idempotency key constraint | Atomic `findOneAndUpdate` with filters inside a transaction; requires replica set and majority write concern |
| Cost/maintainability | One small managed instance; well understood by beginners | Managed Atlas free/low tier viable, but transaction/replica-set setup adds operational nuance |

**Decision:** PostgreSQL. Inventory and booking invariants are relational and must be enforced atomically; database constraints provide a safety net that document storage does not match for this domain.

### 3.3 Better Auth vs. Custom Sessions / JWT

| Criterion | Better Auth (Recommended) | Hand-rolled sessions | Stateless JWT |
|---|---|---|---|
| Delivery speed | Email/password, hashing, reset, sessions, rate limiting, secure cookies out of the box | More code, higher risk of security mistakes | Simple verification, but revocation is hard |
| Session revocation (D5) | DB-backed sessions are revocable; password reset can revoke sessions | Depends on implementation | Cannot revoke individual tokens before expiry without extra state |
| Security defaults | Built-in rate limiting, secure cookies under HTTPS; `cookieCache` caveat documented | Must implement and audit everything | Secret rotation, token storage, and CSRF/XSS exposure require careful design |
| Dependencies | One focused auth dependency (justified by security requirements) | Zero extra dependencies | Low deps (e.g., a JWT library) |
| Maintainability | Documented flows and adapters; framework-agnostic | Bespoke code to maintain | Small but easy to misuse |

**Decision:** Better Auth with PostgreSQL-backed sessions; `cookieCache` disabled or short-lived so password reset and staff approval/revocation take effect promptly. RBAC (Passenger/Staff/Admin + staff approval gate) is enforced in backend APIs, not trusted from the client.

### 3.4 Payment Gateway Options

MVP uses **simulated payments only** (D3): a provider interface with success/failure/cancellation outcomes, idempotent confirmation, and explicit payment states. No gateway credentials, no PCI scope, no real funds.

For future authorized integration (not selected now):

| Option | Strength | Constraint / unknown |
|---|---|---|
| Stripe | Documented idempotency, PaymentIntents, webhooks; strong developer tooling | International cards; BDT/local MFS availability, fees, and merchant eligibility unverified for this project |
| SSLCOMMERZ | Official v4 API with session, IPN, and order-validation/query for Bangladesh channels | Merchant onboarding, fees, and settlement terms require business approval |
| Direct bKash / Nagad merchant APIs | Direct MFS integration | Official, currently accessible developer documentation not verified in this research — **flag as unknown**; do not assume endpoints or policies |

Selecting a live provider is a business/financial decision outside this MVP recommendation. The simulated service should keep the provider boundary small so a future adapter can be added without rewriting booking logic.

### 3.5 Hosting, Testing, Deployment

- **Hosting (recommended): Fly.io** — long-lived Node process + Managed Postgres on a private network (Starter: 2 shared vCPUs, 2GB RAM), suitable for 100–500 simulated users and 50–100 concurrent requests with short transactional DB operations and predictable cost. **Alternatives:** Render/Railway for similar PaaS simplicity; Vercel for lowest-friction Next.js deploys, accepting serverless DB connection-pooling considerations.
- **Local development:** Docker Compose for PostgreSQL, `.env.example` placeholders only, documented seed script for DEMO DATA (subject to K4 approval).
- **Testing:** Vitest for unit/service and DB integration tests — especially concurrent hold allocation, idempotency replay, hold expiry, cancellation/seat release/refund state transitions, and RBAC; Playwright for end-to-end journeys and automated accessibility checks supporting WCAG 2.1 AA (manual keyboard/screen-reader testing remains required per N4).
- **CI/CD:** GitHub Actions runs typecheck, lint, unit/integration tests against a temporary PostgreSQL service, Playwright E2E/accessibility checks, build, and migration check before deployment. Database backups and restore drills are required before any real data; MVP is DEMO DATA only.

## 4. Transaction and Concurrency Approach (Stack-Level Implications)

- Use short PostgreSQL transactions with either `SERIALIZABLE` (retry on serialization failure) or explicit row locking (`SELECT ... FOR UPDATE`) plus conditional `UPDATE ... WHERE available >= ?` on the `(train, travel date, coach, seat class)` inventory row. PostgreSQL's own documentation warns that `SELECT FOR UPDATE` alone does not protect against a later conflicting update unless the row is actually updated.
- Enforce `UNIQUE` constraints for idempotency keys and PNRs; use a `CHECK` constraint so available + held + confirmed never exceeds capacity, and a partial unique index for active holds if needed once C2/DQ1 are resolved.
- Never hold a DB lock while performing payment simulation or any external I/O. Expire stale holds lazily on read/write plus a periodic cleanup job in the app process — no queue service in MVP.
- Keep all shared validation rules in one server-provided configuration source consumed by both frontend and backend (N2).

## 5. Important Trade-Offs and Risks

1. **Hot-seat contention:** With 50–100 concurrent users targeting the same coach/class, row locking intentionally serializes those requests; keep transactions short and measure the <500ms target under load.
2. **Next.js cadence:** Pin the current 16.5.x LTS line and apply security releases promptly (Dec 2026 security release shows active maintenance).
3. **Better Auth cache vs. revocation:** Disabling `cookieCache` costs a DB lookup per session check but guarantees immediate revocation for password reset and staff approval changes.
4. **Managed Postgres cost vs. control:** A small managed instance starts free/low-cost but egress, backups, and scaling can grow; review provider pricing before deployment approval.
5. **Unresolved domain decisions still block schema design:** C2 (count vs. seat numbers), DQ1 (segment vs. whole-train inventory), DQ5 (payment-pending handling), and K3 (idempotency replay semantics) must be decided before writing migrations or booking code.

## 6. Approval Needed

Approve this stack before package installation or setup. It does **not** resolve business-policy blockers in `docs/planning/OPEN_QUESTIONS.md`, select a live payment gateway, or authorize spending on paid hosting tiers.
