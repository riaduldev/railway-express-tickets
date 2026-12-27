# ADR-0002: Better Auth with database-backed sessions

- Status: **Proposed (pending approval)**
- Date: 2026-12-28
- Deciders: pending

## Context

Requirement D5 (approved) mandates email/password, secure hashing, password reset, secure sessions, backend authorization, and MFA out of MVP. `docs/architecture/TECH_STACK_DECISIONS.md` §3.3 compared Better Auth (database-backed sessions) against hand-rolled sessions and stateless JWT.

## Options

1. **Better Auth with database-backed sessions** (recommended).
2. **Hand-rolled session store** (custom code for hashing, sessions, reset).
3. **Stateless JWT** with no individual revocation.

## Decision

Adopt **Better Auth with database-backed sessions** (PostgreSQL adapter). `cookieCache` is disabled (or kept short-lived) so password reset and staff approval/revocation take effect immediately. Better Auth supplies email/password, hashing, reset, revocable sessions, and built-in rate limiting.

## Consequences

- Pros: fewer auth code paths, secure defaults, immediate revocation, built-in brute-force protection.
- Cons: `cookieCache` disabled costs a DB lookup per session check; one more dependency is justified by the security requirements.
- JWT was rejected because sessions cannot be revoked before expiry without extra state.
- Trade-off: password reset delivery channel (C9) and token lifetimes remain open decisions.

See `docs/planning/OPEN_QUESTIONS.md` (C9) and `docs/security/SECURITY_AND_THREAT_MODEL.md` §4.
