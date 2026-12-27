# ADR-0005: Simulated payment provider interface

- Status: **Proposed (pending approval) — grounded in approved D3 (simulated payments only)**
- Date: 2026-12-28
- Deciders: pending

## Context

Requirement D3 (approved) mandates simulated payments with outcomes success, failure, and cancellation; no real gateway, credentials, or money movement. `docs/architecture/TECH_STACK_DECISIONS.md` §3.4 compares a simulated provider behind a provider interface against live gateway options (Stripe, SSLCOMMERZ). A future, authorized live integration (DQ10) must not require rewriting booking logic.

## Options

1. **Simulated payment service behind a provider interface** (recommended; directly follows approved D3).
2. **Live gateway (Stripe or SSLCOMMERZ) in MVP** (not approved).
3. **No provider abstraction** (direct coupling to a specific SDK).

## Decision

Adopt **a simulated payment service behind a small `PaymentProvider` interface** with success/failure/cancellation outcomes and idempotent confirmation. No gateway credentials, no PCI scope, and no real funds in MVP. The interface is the extension point for a future authorized live provider; when that happens, webhook signature verification (per OWASP Webhook Security Cheat Sheet) and event dedup must be added.

## Consequences

- Pros: no payment credentials, no PCI scope, simple concurrency/idempotency integration; future provider adapter is isolated.
- Cons: the live-provider path remains unimplemented and must be designed when approved (blocked by DQ10 and business/financial approval).

See `docs/api/API_SPECIFICATION.md` §9 and `docs/security/SECURITY_AND_THREAT_MODEL.md` §8.
