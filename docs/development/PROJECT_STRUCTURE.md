# PROJECT_STRUCTURE.md — Repository Layout

Reference for where files live in this repository. Derived from `docs/architecture/SYSTEM_ARCHITECTURE.md` §3 (modular monolith structure) and the operational scripts named in `docs/deployment/PRODUCTION_GUIDE.md` §5–§7.

## 1. Top-level layout

```
.
├── AGENTS.md
├── README.md (when created)
├── package.json                 # npm scripts (typecheck, lint, format:check, test, db:migrate, db:migrate:check, build, start)
├── next.config.js               # security headers (PRODUCTION_GUIDE §6)
├── Dockerfile                   # Node 20.9+ image build (PRODUCTION_GUIDE §4)
├── fly.toml                     # Fly.io app config (PRODUCTION_GUIDE §4)
├── compose.yaml                 # local PostgreSQL 19 (PRODUCTION_GUIDE §2)
├── .env.example                 # placeholder environment variables (PRODUCTION_GUIDE §3)
├── .dockerignore
├── .github/
│   └── workflows/
│       ├── ci.yml              # CI pipeline (PRODUCTION_GUIDE §7)
│       └── deploy.yml          # deploy (PRODUCTION_GUIDE §7)
├── db/
│   └── migrations/             # plain numbered SQL files (PRODUCTION_GUIDE §5)
├── docs/                       # approved documentation (this repository's source of truth)
├── scripts/                    # small Node.js runner for db:migrate / db:migrate:check
└── src/
    ├── app/                    # Next.js App Router route groups and thin HTTP adapters
    ├── modules/                # framework-independent domain services
    └── shared/                 # DB transaction helper, domain errors, HTTP helpers, shared types
```

## 2. `src/app/` (Next.js App Router)

Route groups per SYSTEM_ARCHITECTURE §3:

- `(public)/search/` — search UI (guest access pending C1)
- `(auth)/login`, `(auth)/register`, `(auth)/reset-password`
- `(passenger)/bookings`, `(passenger)/tickets/[pnr]`
- `(staff)/schedules`, `(staff)/bookings/assist`
- `(admin)/users`, `(admin)/railway-data`, `(admin)/inventory`, `(admin)/bookings`, `(admin)/settings`, `(admin)/audit`
- `api/` — thin HTTP adapters: parse, auth check, call service, map errors

## 3. `src/modules/`

`identity`, `railway-data`, `inventory`, `booking`, `payment`, `cancellation`, `ticketing`, `configuration`, `audit` (SYSTEM_ARCHITECTURE §3/§5).

## 4. Database migrations

- Files are plain numbered SQL (e.g., `0001_initial_schema.sql`) in `db/migrations/`.
- Apply with `npm run db:migrate`; check for drift with `npm run db:migrate:check` (used in CI, PRODUCTION_GUIDE §5/§7).
- Policy: forward-only; never edit an already-applied migration (PRODUCTION_GUIDE §5).

## 5. Seed script

A documented seed script for DEMO DATA is required (TECH_STACK_DECISIONS §3.5: "documented seed script for DEMO DATA (subject to K4 approval)"). Its location and content are pending K4 (final DEMO DATA content is an open decision); none is created until K4 is resolved.

## 6. Tests

- Unit/integration: Vitest (`npm test`).
- Concurrency tests (50–100 concurrent, <500 ms target, J8) and E2E/axe accessibility runs are required by `docs/deployment/PRODUCTION_GUIDE.md` §7 and `docs/testing/TESTING_STRATEGY.md`, but no test files or runner configs exist yet; they will be added when implementation begins.
