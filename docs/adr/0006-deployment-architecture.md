# ADR-0006: Fly.io deployment architecture

- Status: **Proposed (pending approval)**
- Date: 2026-12-28
- Deciders: pending

## Context

`docs/architecture/TECH_STACK_DECISIONS.md` §3.5 recommends Fly.io: a long-lived Node process (Next.js) plus Managed PostgreSQL on a private network, suitable for 100–500 simulated users and 50–100 concurrent requests. Alternatives considered: Vercel (native Next.js, but serverless DB connection-pooling caveats), Render/Railway (PaaS simplicity), and Kubernetes (operational overhead not justified for MVP).

## Options

1. **Fly.io: long-lived Node app + Managed Postgres on private network** (recommended).
2. **Vercel** with Marketplace Postgres.
3. **Render/Railway**.
4. **Kubernetes**.

## Decision

Adopt the **Fly.io** deployment: Docker image built from the committed `Dockerfile`; `fly.toml` with `[http_service]` (internal_port matching the app port, `force_https = true`); Managed Postgres (PG 19) attached via `fly mpg attach` and reachable only through the private network.

## Consequences

- Pros: long-lived processes and stable DB connections (required by the concurrency strategy), predictable cost at MVP scale, built-in health checks and metrics.
- Cons: vendor lock-in; some configuration must be maintained in `fly.toml`; backup/restore via `fly mpg` commands (see `docs/deployment/PRODUCTION_GUIDE.md` §5).

See `docs/deployment/PRODUCTION_GUIDE.md` and `docs/adr/0001-database-selection.md`.
