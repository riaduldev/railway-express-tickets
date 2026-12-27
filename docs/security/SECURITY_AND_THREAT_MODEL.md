# SECURITY_AND_THREAT_MODEL.md — Railway Ticket Booking Platform

**Status:** Security design for approval. Based on `docs/planning/PROJECT_SPECIFICATION.md` (D1–D8, N1–N5, FR-1–FR-13), `docs/architecture/SYSTEM_ARCHITECTURE.md`, `docs/database/DATABASE_DESIGN.md`, and `docs/api/API_SPECIFICATION.md`. No application code written. MVP is a **DEMO DATA simulation** with simulated payments; no real money, real tickets, or live gateway. Business-policy IDs reference `docs/planning/OPEN_QUESTIONS.md` and remain unresolved where noted.

## 1. Guidance and Source Base

| Source | Use in this plan |
|---|---|
| [OWASP Top 10:2025](https://owasp.org/Top10/2025/) | Risk categories A01–A10 used in the threat table below |
| [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/index.html): [Authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html), [Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), [CSRF Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html), [XSS Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html), [SQL Injection Prevention](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html), [Input Validation](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html), [CORS Security](https://cheatsheetseries.owasp.org/cheatsheets/CORS_Security_Cheat_Sheet.html), [Secrets Management](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html), [Logging](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html), [Webhook Security](https://cheatsheetseries.owasp.org/cheatsheets/Webhook_Security_Cheat_Sheet.html) | Concrete control design |
| [OWASP ASVS index](https://cheatsheetseries.owasp.org/IndexASVS.html) | Verification checklist basis for future security assessment |
| [Stripe Webhook Signature verification](https://docs.stripe.com/webhooks/signature.md) | Future live-provider webhook verification reference (no gateway selected in MVP) |
| [SSLCOMMERZ v4 API](https://developer.sslcommerz.com/doc/v4) | Future Bangladesh payment-channel reference (IPN + Order Validation; not selected) |

## 2. Trust Boundaries and Protected Assets

```mermaid
flowchart LR
  Browser["Untrusted Browser\n(user input, cookies, client code)"] -->|HTTPS + Origin/Fetch-Metadata checks| App["Next.js Route Handlers\nserver-side authz + validation"]
  App -->|parameterized queries, short transactions| DB[("PostgreSQL 19\ninventory, bookings, audit")]
  App -->|interface only, no credentials| Sim["Simulated Payment Adapter\nMVP"]
  Admin["Admin / Approved Staff Browser"] -->|same boundary + RBAC| App
  Future["Future Authorized Payment Provider\nNOT in MVP"] -.->|signed HTTPS webhook| App
```

**Assets to protect:** account credentials and sessions; passenger personal data (`booking_passengers`: name, age, gender); booking/PNR and ticket data; seat inventory counters and idempotency keys; system settings (including DEMO DATA lock); audit logs; environment secrets.

**Primary threats:** credential theft/session hijacking; privilege escalation and broken access control (IDOR on booking/PNR/payment/refund); race conditions causing over-allocation or double booking; forged or replayed payment confirmations (future webhooks); injection and XSS; secret leakage into logs or responses; unauthorized removal of DEMO DATA labeling.

## 3. Threat Model Summary (OWASP Top 10:2025 Mapping)

| OWASP category | Project-specific threat | Primary controls | Section |
|---|---|---|---|
| A01 Broken Access Control | Passenger accesses another user's booking/PNR/payment/refund; unapproved staff acts; admin edits DEMO DATA label | DB-backed session role, `requireRole()` on every handler, ownership filter on every query, `404` for cross-user PNR/booking, staff approval gate, immutable `is_demo` | §4, §5 |
| A02 Security Misconfiguration | Debug endpoints/verbose errors exposed; insecure cookies; HTTP allowed | HTTPS/HSTS at host, `Secure`/`HttpOnly`/`SameSite` cookies, generic `500`, no diagnostics in `/api/health`, pin Next.js 16 LTS security patches | §7, §11 |
| A03 Software Supply Chain Failures | Vulnerable npm dependencies | Minimal dependencies per `AGENTS.md`, lockfile, `npm audit` in CI, pin Next.js 16.5.x LTS, review before adding packages | §11 |
| A04 Cryptographic Failures | Plaintext passwords or leaked secrets | Better Auth salted password hashing; secrets only via env/secret store; no secrets in code/logs | §4, §11 |
| A05 Injection | SQL injection via search/filters; XSS in passenger names or ticket view | Parameterized queries only; React escaping + content-security policy; strict input validation | §6, §7 |
| A06 Insecure Design | Over-allocation under concurrency; duplicate booking on replay; hardcoded invented policy | Atomic DB transactions + constraints (§9), idempotency keys, configurable rules (N2/FR-13) | §6, §9 |
| A07 Authentication Failures | Brute force, credential stuffing, session fixation, non-revocable sessions | Better Auth email/password + built-in rate limits, DB-backed revocable sessions, `cookieCache` disabled, `revokeOtherSessions` on reset, no MFA in MVP (D5) | §4 |
| A08 Software or Data Integrity Failures | Forged simulated payment outcome or future forged webhook; tampered audit log | Server-side state machine only; append-only audit log; future HMAC webhook verification + event-ID dedup (§8) | §8, §9 |
| A09 Security Logging and Alerting Failures | Passwords/tokens/payment secrets in logs; missing admin audit trail | Secret redaction, allowlisted audit metadata, no full request bodies logged, admin mutations audited (N4), 12-month proposed retention pending K5 | §11 |
| A10 Mishandling of Exceptional Conditions | Unhandled error leaks internals; retry creates duplicate booking; expired hold resurrected | Generic error envelope with `requestId`, rate limiting (§8), idempotent replay rules (N1/K3), fail-closed transactions | §8, §9, §11 |

## 4. Authentication and RBAC

- **Session mechanism (D5):** Better Auth cookie-based DB sessions (`user`, `session`, `account`, `verification`). `cookieCache` is **disabled** so password reset and staff approval/revocation take effect immediately (TECH_STACK_DECISIONS §3.3). Cookies: `Secure` (HTTPS), `HttpOnly`, `SameSite=Lax` or `Strict` consistent with CSRF policy (§7).
- **Password storage:** Better Auth salted secure hashing only; application code never reads, stores, copies, or logs plaintext passwords. Registration establishes a `PASSENGER` session (FR-9/J2).
- **Password reset (C9 pending):** `request-password-reset` returns a generic success response regardless of whether the email exists (no account enumeration); tokens are single-use and short-lived (lifetime pending C9); completion revokes other sessions (`revokeOtherSessions`, J2). Delivery channel is not invented.
- **Backend authorization (D6/FR-10):** every non-public Route Handler calls `identity.getSession()` then `requireRole()` **before** any service/DB call (OWASP Authorization Cheat Sheet: validate permission on every request). UI hiding is never a security control.
  - `PASSENGER`: own bookings, payments, cancellations, tickets only.
  - `STAFF`: inactive until `staff_approvals.status = APPROVED`; sign-in/service denies with `403 STAFF_APPROVAL_REQUIRED`. Scope of schedule/booking assistance pending C7.
  - `ADMIN`: users/approvals, railway data, inventory, settings, audit logs; cannot disable DEMO DATA mode (K4/N5); booking override bounds pending C8. Admin self-demotion / removal of last admin blocked (technical guardrail, C8).
- **Session lifecycle:** sign-out revokes the DB session; expired sessions fail closed (`401`). Admin role/approval changes are effective on the next request with no cached role.

## 5. Resource Ownership (IDOR Prevention)

OWASP A01 / Insecure Direct Object Reference Prevention:

- `bookings.user_id` is always derived from the verified DB session — never from request body, query, or headers.
- Every read/write of `bookings`, `booking_passengers`, `payments`, `booking_cancellations`, `seat_releases`, `refunds`, and tickets filters by ownership (`user_id = session.user.id`) for Passenger role.
- `GET /api/tickets/{pnr}` and `GET /api/bookings/{bookingId}` return neutral `404 NOT_FOUND` for unknown **or another user's** resource, preventing existence disclosure (J6). `idempotency_key` is scoped per user so one user cannot replay another user's request.
- Staff and Admin cross-user access must go through explicit scope checks (C7/C8); until those are approved, cross-user booking reads/mutations are denied.
- Railway data catalogue reads are shared DEMO DATA; mutations are Admin-only and audited.
- No destructive deletes are exposed on any API (AGENTS.md).

## 6. Input Validation and Safe Data Handling

- **Single validation source (N2/FR-3):** client and server consume `GET /api/config/validation`. Server validation is authoritative; client checks are UX only. Gender allowed values and age limits are **not invented** — until K1 is approved, booking submission with passenger gender/age is gated rather than accepting arbitrary values.
- **Type/format checks:** UUID path/query IDs; `YYYY-MM-DD` travel dates within configured window (default 30 days); `passengers` count `1..maxPassengersPerBooking` (default 4); strict JSON `Content-Type`; allowlisted `sort` fields and `page`/`pageSize` bounds; maximum request body size (configured technical value, not invented here).
- **Allowlisting over denylisting (OWASP Input Validation):** convex choice from `outcome: SUCCESS | FAILURE | CANCELLED` and `decision: APPROVE | REJECT`; reject unexpected fields on mutation endpoints to prevent mass assignment of `role`, `user_id`, `is_demo`, `status`, `pnr`, or counters.
- **Output:** `error.details` contains field names and safe issue text only; never echo raw input containing markup or secrets into HTML unescaped.

## 7. XSS, CSRF, Injection and CORS

| Threat | Controls |
|---|---|
| **XSS (A05)** | React/Next.js escapes rendered text by default; avoid `dangerouslySetInnerHTML`, raw HTML string concatenation, and untrusted `href`/`src` schemes. Set a restrictive Content Security Policy (`default-src 'self'`, `script-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`) with `Vary` where responses differ by headers, verified in CI tests. Remember OWASP guidance: **XSS defeats CSRF defenses**, so XSS prevention is prerequisite. |
| **CSRF (A01)** | Cookie-based sessions require CSRF protection for all state-changing methods (`POST`/`PUT`/`PATCH`). Apply OWASP CSRF Prevention Cheat Sheet layered approach: (1) `Secure`/`HttpOnly`/`SameSite` cookies (defense in depth, not sole control), (2) verify `Origin` (and `Referer` fallback) against the application origin plus Fetch Metadata `Sec-Fetch-Site` checks for modern browsers (fail-safe for unsafe cross-site requests; exempt genuinely cross-origin future webhook route only), (3) prefer the framework's built-in CSRF protection; if added, use synchronizer token or signed session-bound HMAC double-submit cookie (never naive double-submit). Never use `GET` for state changes. |
| **Injection (A05)** | All DB access uses parameterized queries / safe query builder; **no string concatenation** for SQL. `sort` and filter column names come from a fixed server-side allowlist mapped to column identifiers. No OS command execution from user input. |
| **CORS (A02)** | MVP is a single-origin modular monolith: **no CORS headers by default** (same-origin only). Never set `Access-Control-Allow-Origin: *` with credentials. If a future separate frontend is approved, use an explicit origin allowlist of domains we control, `Access-Control-Allow-Credentials: true` only for listed origins, narrow methods/headers, and include `Vary: Origin` (OWASP CORS Security Cheat Sheet). Avoid wildcard subdomain regexes. |

## 8. Rate Limiting and Abuse Controls (D7/FR-11)

- **Auth routes:** Better Auth built-in rate limiting on `/api/auth/*` (brute-force and reset abuse protection).
- **Booking-critical routes:** additional server-side rate limits on `POST /api/bookings`, `POST /api/bookings/{id}/payments`, `POST /api/bookings/{id}/cancellation`, plus search/availability endpoints to protect DB under load. Exceeded → `429 RATE_LIMITED` with `Retry-After`; no internal detail.
- **Keying:** per authenticated user and per source IP for unauthenticated routes (health/config excluded from strict limits). Store counters in PostgreSQL in MVP (no Redis dependency); clean up expired counters periodically.
- **Numeric thresholds are not invented here** — configure them during implementation after load testing against the 50–100 concurrent users / <500ms target (D7/J8) and record the approved values.
- **Body size / timeouts:** enforce maximum JSON body size and short transaction timeouts so a slow or abusive client cannot hold row locks.

## 9. Payment Webhook Verification (Future Integration Only)

**MVP scope (D3):** simulated payments via `POST /api/bookings/{id}/payments` with `outcome: SUCCESS | FAILURE | CANCELLED` — **no external gateway, no webhook endpoint, no gateway credentials, no PCI scope**. All state transitions are server-side inside short DB transactions (T2/T3).

**When a live provider is approved (outside MVP), the webhook handler must satisfy OWASP Webhook Security Cheat Sheet:**

1. **Transport:** HTTPS only, TLS 1.2+ (prefer 1.3), POST-only (`405` for other methods).
2. **Authenticity:** verify HMAC-SHA256 signature over the **raw request body** using the provider's official library (e.g., Stripe `constructEvent()` with `Stripe-Signature` and endpoint secret; for SSLCOMMERZ, validate IPN plus call Order Validation API). Constant-time comparison; reject unknown signature schemes; return generic `401` on missing/invalid signature.
3. **Replay protection:** check authenticated timestamp freshness where the provider supplies it (e.g., 5-minute tolerance with synchronized clocks) and deduplicate by authenticated event ID; persist processed event IDs across the provider's retry window; return `200` for already-processed events without repeating side effects.
4. **Idempotent processing:** webhook handler must not assume event order; fetch current payment state before mutating; enforce partial unique index on one `SUCCEEDED` payment per booking and unique `provider_reference` (DQ5). Never confirm inventory or issue a PNR twice.
5. **CSRF exemption scope:** exempt **only** the verified webhook route from CSRF checks — signature verification is the replacement control.
6. **Payload hygiene:** max body size, strict `Content-Type`, schema validation before processing; parameterized DB access; no full payloads in logs.
7. **Secrets:** one signing secret per webhook endpoint in a secrets manager, `.env.example` placeholders only, planned rotation with overlap window, immediate revocation on compromise, redact signature headers in logs.
8. **Fail securely:** `200` only after durable processing/queueing, `400` malformed, `401` bad signature, `429` with `Retry-After` on floods; alert on spikes in signature failures.

## 10. Idempotency and Booking Concurrency (D2/N1/N3/J8)

- **Idempotency (N1/K3):** `booking_requests.idempotency_key` has a `UNIQUE` constraint; insert is the first step of T1 so concurrent replays with the same key cannot create two bookings. Same key + same payload returns stored result (`Idempotency-Replayed: true`); same key + different payload → `409 IDEMPOTENCY_PAYLOAD_MISMATCH`. Matching passenger names or journey details alone **never** cause rejection. Replay after hold expiry returns `409 HOLD_EXPIRED` and cannot resurrect seats (J4).
- **Atomic allocation (T1):** short PostgreSQL transaction using `SELECT ... FOR UPDATE` on `seat_inventory` plus an actual conditional `UPDATE ... WHERE available_count >= :qty` (PostgreSQL docs warn `FOR UPDATE` alone does not block a later conflicting update), `CHECK (held_count + confirmed_count + available_count = capacity)`, and consistent lock ordering to avoid deadlocks. Serialization failures are retried a bounded number of times.
- **No lock across I/O:** never hold a DB transaction/lock while performing payment simulation or any external call. Hold expiry is enforced lazily on inventory read/write and by periodic cleanup (T4), guarded on `seat_holds.status` so restoration occurs once.
- **Confirmation (T2):** lock booking/hold/inventory, verify `expires_at > now()`, move `held_count → confirmed_count`, assign unique `pnr` (`UNIQUE`), record one `SUCCEEDED` payment (partial unique index pending DQ5).
- **Cancellation (T5/N3):** separate `cancellation_status`, `seat_release_status`, `refund_status`; unique `seat_releases.booking_id` prevents duplicate inventory restoration; atomic with cancellation state change or atomic release scheduling (K2/DQ9).
- **Admin edits (T6/C6):** capacity cannot be reduced below `held_count + confirmed_count`; schedule/route changes cannot silently invalidate active holds or confirmed bookings; all changes audited.

## 11. Secret and Sensitive-Data Protection

- **Secrets:** all secrets (DB password, Better Auth secret, future webhook signing secrets, email provider credentials) come from environment variables / Fly.io secrets; repository contains **only** `.env.example` placeholders. No hardcoded secrets, tokens, or credentials (AGENTS.md).
- **Logging (N4/J9):** never log passwords, session tokens, reset tokens, `Idempotency-Key` values, signature headers, or payment secrets. Log `requestId`, method, path, status, latency, and sanitized actor ID only. `AUDIT_LOGS.metadata` is allowlisted/redacted before write. Admin actions are audited; log is append-only with configurable retention (12-month proposed default pending K5).
- **Data minimization:** store only approved passenger fields (`name`, `age`, `gender`) and account email; no card/MFS data in MVP. Deletion/anonymization workflows are documented as configurable only pending legal/privacy verification (K5/DQ11).
- **Error handling:** `500 INTERNAL_ERROR` returns a safe generic message + `requestId`; no stack traces, SQL, or internal paths. `/api/health` exposes no database or version details.
- **Transport & hosting:** HTTPS enforced with HSTS at Fly.io; Managed Postgres on Fly private network (no public DB exposure); least-privilege DB credentials; regular dependency auditing (`npm audit`) and Next.js 16.5.x LTS security patching.
- **Simulation integrity (N5/K4):** `DEMO_DATA` mode and `is_demo` labeling cannot be disabled through admin API or settings; every UI view, ticket, and print output carries the non-official disclaimer.

## 12. Security Acceptance Checklist

| # | Control | Verification method |
|---|---|---|
| SC-1 | No unauthenticated access to passenger/admin endpoints | Authorization test matrix (see `TESTING_STRATEGY.md §5`) |
| SC-2 | Cross-user booking/PNR/payment/refund access returns neutral `404` | Integration + E2E IDOR tests (J6) |
| SC-3 | Unapproved staff cannot sign in or act; admin approval audited | Integration test T7/J7 |
| SC-4 | Password reset revokes other sessions; no account enumeration | Auth integration tests (J2) |
| SC-5 | Shared config drives validation; no invented gender/age values | Config + booking validation tests (K1/N2) |
| SC-6 | CSRF, XSS, SQL injection, CORS checks pass | Playwright security checks + automated dependency audit |
| SC-7 | Rate limits return `429` + `Retry-After` without data leakage | Load/abuse tests (numeric limits TBD) |
| SC-8 | 50–100 concurrent bookings never over-allocate or duplicate PNR | Concurrency test (J8) |
| SC-9 | Idempotent replay and expired-hold replay safe | Booking/payment edge-case tests (J3/J4) |
| SC-10 | No secrets or passenger-sensitive values in logs/audit/errors | Log-scrubbing unit + integration tests (J9) |
| SC-11 | DEMO DATA label cannot be removed via admin API | Admin settings test (K4/J7) |
| SC-12 | Future webhook verification (when enabled) rejects forged, stale, replayed deliveries | Webhook security tests (§9, future) |

## 13. Unresolved Security-Relevant Decisions

| ID | Impact |
|---|---|
| K1, N2 | Gender/age validation gating blocks booking submission until approved |
| C1 | Guest vs. authenticated search changes unauthenticated route surface |
| C7, C8 | Staff and admin cross-user override scopes determine authorization matrix |
| C9 | Password reset delivery channel and token lifetime |
| K3, DQ5, DQ7 | Idempotency replay semantics, payment `UNKNOWN` outcome, PNR format |
| K4, K5, DQ11 | DEMO DATA final content, audit/passenger retention and legal disclaimers |
| — | Concrete rate-limit values, CSP deployment details, and future provider/webhook secret rotation procedure |
