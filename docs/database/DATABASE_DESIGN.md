# DATABASE_DESIGN.md — Railway Ticket Booking Platform

**Status:** Design proposal for approval. PostgreSQL 19. No migrations or code implemented. All monetary/date/time values are DEMO DATA simulation values; no official railway or legal policy is encoded.

## 1. Entity Overview (ER Diagram)

```mermaid
erDiagram
  USERS ||--o{ SESSIONS : "has"
  USERS ||--o| STAFF_APPROVALS : "approval"
  USERS ||--o{ BOOKINGS : "makes"
  USERS ||--o{ BOOKING_REQUESTS : "submits"
  USERS ||--o{ AUDIT_LOGS : "acts"
  USERS ||--o{ SYSTEM_SETTINGS : "updates"

  STATIONS ||--o{ ROUTE_STOPS : "stop"
  STATIONS ||--o{ ROUTES : "origin or destination"
  TRAINS ||--o{ ROUTES : "serves"
  TRAINS ||--o{ SCHEDULES : "operates"
  TRAINS ||--o{ COACHES : "contains"
  ROUTES ||--o{ ROUTE_STOPS : "ordered stops"
  ROUTES ||--o{ SCHEDULES : "used by"
  ROUTES ||--o{ FARES : "priced by"
  SEAT_CLASSES ||--o{ COACHES : "classifies"
  SEAT_CLASSES ||--o{ FARES : "priced for"
  COACHES ||--o{ SEAT_INVENTORY : "capacity for date"

  SEAT_INVENTORY ||--o{ SEAT_HOLDS : "tracks held seats"
  SEAT_INVENTORY ||--o{ SEAT_RELEASES : "restored by"
  BOOKING_REQUESTS ||--o| BOOKINGS : "idempotent create"
  BOOKINGS ||--|{ BOOKING_PASSENGERS : "contains"
  BOOKINGS ||--o| SEAT_HOLDS : "active hold"
  BOOKINGS ||--o{ PAYMENTS : "paid by"
  BOOKINGS ||--o| BOOKING_CANCELLATIONS : "cancelled by"
  BOOKINGS ||--o{ SEAT_RELEASES : "releases seats"
  BOOKINGS ||--o{ REFUNDS : "refunded by"
  PAYMENTS ||--o{ REFUNDS : "may refund"

  USERS {
    uuid id PK
    string email UK
    string name
    string role
    boolean demo_user
  }
  SESSIONS {
    uuid id PK
    uuid user_id FK
    string token UK
    timestamp expires_at
  }
  STAFF_APPROVALS {
    uuid id PK
    uuid user_id UK, FK
    string status
    uuid approved_by FK
    timestamp decided_at
  }
  STATIONS {
    uuid id PK
    string code UK
    string name
    boolean is_demo
  }
  TRAINS {
    uuid id PK
    string code UK
    string name
    boolean is_demo
  }
  ROUTES {
    uuid id PK
    uuid train_id FK
    uuid origin_station_id FK
    uuid destination_station_id FK
    boolean is_demo
  }
  ROUTE_STOPS {
    uuid id PK
    uuid route_id FK
    uuid station_id FK
    int stop_sequence
    time arrival_time
    time departure_time
  }
  SCHEDULES {
    uuid id PK
    uuid train_id FK
    uuid route_id FK
    date effective_from
    date effective_to
    int[] running_days
    boolean active
  }
  SEAT_CLASSES {
    uuid id PK
    string code UK
    string name
  }
  COACHES {
    uuid id PK
    uuid train_id FK
    uuid seat_class_id FK
    string coach_code
  }
  FARES {
    uuid id PK
    uuid route_id FK
    uuid seat_class_id FK
    numeric amount
    string currency
    date effective_from
    date effective_to
  }
  SEAT_INVENTORY {
    uuid id PK
    uuid train_id FK
    date travel_date
    uuid coach_id FK
    uuid seat_class_id FK
    int capacity
    int held_count
    int confirmed_count
    int available_count
    int version
  }
  BOOKING_REQUESTS {
    uuid id PK
    string idempotency_key UK
    uuid user_id FK
    string request_hash
    uuid booking_id FK
    timestamp created_at
  }
  BOOKINGS {
    uuid id PK
    uuid user_id FK
    uuid train_id FK
    date travel_date
    uuid origin_station_id FK
    uuid destination_station_id FK
    uuid coach_id FK
    uuid seat_class_id FK
    string status
    string pnr UK
    numeric total_fare
    string currency
    int seat_count
    timestamp hold_expires_at
  }
  BOOKING_PASSENGERS {
    uuid id PK
    uuid booking_id FK
    int passenger_sequence
    string name
    int age
    string gender
  }
  SEAT_HOLDS {
    uuid id PK
    uuid booking_id UK, FK
    uuid inventory_id FK
    int seats_held
    string status
    timestamp expires_at
    timestamp released_at
  }
  PAYMENTS {
    uuid id PK
    uuid booking_id FK
    string provider
    string status
    string outcome
    numeric amount
    string currency
    string provider_reference UK
    timestamp completed_at
  }
  BOOKING_CANCELLATIONS {
    uuid id PK
    uuid booking_id UK, FK
    string cancellation_status
    string seat_release_status
    string refund_status
    timestamp requested_at
    timestamp decided_at
  }
  SEAT_RELEASES {
    uuid id PK
    uuid booking_id UK, FK
    uuid inventory_id FK
    int seats_restored
    string status
    timestamp released_at
  }
  REFUNDS {
    uuid id PK
    uuid booking_id FK
    uuid payment_id FK
    string status
    numeric amount
    string currency
    timestamp processed_at
  }
  SYSTEM_SETTINGS {
    string key PK
    jsonb value
    string scope
    uuid updated_by FK
    timestamp updated_at
  }
  AUDIT_LOGS {
    uuid id PK
    uuid actor_user_id FK
    string action
    string entity_type
    uuid entity_id
    jsonb metadata
    timestamp created_at
  }
```

## 2. Entity Definitions by Module

**Identity (Better Auth tables: `user`, `session`, `account`, `verification` + app tables)**
- `USERS`: Better Auth core fields (`id`, `email`, `email_verified`, `name`, `created_at`, `updated_at`) + `role` (`PASSENGER`/`STAFF`/`ADMIN`) and `demo_user` flag; password hashes live in Better Auth `account`, never in `USERS` or logs.
- `SESSIONS`: Better Auth DB-backed session table (`token` unique, `user_id`, `expires_at`, `ip_address`, `user_agent`).
- `STAFF_APPROVALS`: `user_id` unique FK, `status` (`PENDING`/`APPROVED`/`REJECTED`), `approved_by` FK → `USERS`, `decided_at`. Staff role is inactive until `APPROVED` (D6).

**Railway data (all DEMO DATA, project-owner approval pending K4)**
- `STATIONS`, `TRAINS`: unique `code`, `name`, `is_demo` (default `true`, immutable in MVP).
- `ROUTES`: `train_id`, `origin_station_id`, `destination_station_id`, `is_demo`.
- `ROUTE_STOPS`: ordered stops (`stop_sequence`, `arrival_time`, `departure_time`) for a route.
- `SCHEDULES`: `train_id`, `route_id`, `effective_from`, `effective_to`, `running_days`, `active`; timezone pending K11.
- `SEAT_CLASSES`, `COACHES`: class code/name; coach belongs to train and class, unique `(train_id, coach_code)`.
- `FARES`: fare per `(route_id, seat_class_id, effective_from)`; segment-based fare rules pending DQ1/K4.

**Inventory and booking**
- `SEAT_INVENTORY`: one row per `(train_id, travel_date, coach_id, seat_class_id)` (approved D2); `capacity`, `held_count`, `confirmed_count`, `available_count`, `version` for optimistic/concurrency checks. Segment-level key pending DQ1.
- `BOOKING_REQUESTS`: `idempotency_key` unique, `user_id`, `request_hash`, `booking_id`, `created_at`; enforces N1.
- `BOOKINGS`: `user_id`, journey fields, selected `coach_id`/`seat_class_id`, `status`, `pnr` (nullable until confirmed, unique when set), `total_fare`, `currency`, `seat_count`, `hold_expires_at`. State model pending C3.
- `BOOKING_PASSENGERS`: `booking_id`, `passenger_sequence`, `name`, `age`, `gender`; validation values pending K1/N2.
- `SEAT_HOLDS`: one row per booking, `inventory_id`, `seats_held`, `status` (`HELD`/`CONVERTED`/`RELEASED`/`EXPIRED`), `expires_at`, `released_at`.

**Payment, cancellation, refund**
- `PAYMENTS`: `booking_id`, `provider = SIMULATED`, `status`, `outcome` (success/failure/cancellation), `amount`, `currency`, `provider_reference` unique, `completed_at`. `UNKNOWN` outcome pending DQ5.
- `BOOKING_CANCELLATIONS`: one row per booking with **separate** `cancellation_status`, `seat_release_status`, `refund_status` (N3), `requested_at`, `decided_at`.
- `SEAT_RELEASES`: unique `booking_id`, `inventory_id`, `seats_restored`, `status`, `released_at`; prevents duplicate inventory restoration (N3).
- `REFUNDS`: `booking_id`, `payment_id`, `status`, `amount`, `currency`, `processed_at`; simulated refunds only (D4).

**Configuration & audit**
- `SYSTEM_SETTINGS`: `key` PK, `value` JSONB, `scope`, `updated_by`, `updated_at`; stores configurable rules (max passengers, booking window, hold TTL, cancellation policy, retention, validation rules).
- `AUDIT_LOGS`: append-only `actor_user_id`, `action`, `entity_type`, `entity_id`, sanitized `metadata` JSONB, `created_at`; proposed 12-month retention pending K5; never contains passwords, tokens, or payment secrets (N4).

## 3. Constraints and Indexes

**Primary/Foreign keys:** UUID PKs on all entities except `SYSTEM_SETTINGS.key`; FK enforcement on all relationships; `ON DELETE RESTRICT` for railway/booking/payment history (no destructive deletes without approval per `AGENTS.md`).

**Unique constraints**
- Better Auth: `users.email`, `sessions.token`; `staff_approvals.user_id`.
- Railway data: `stations.code`, `trains.code`, `(routes.train_id, routes.origin_station_id, routes.destination_station_id)`, `(route_stops.route_id, route_stops.stop_sequence)`, `(route_stops.route_id, route_stops.station_id)`, `(coaches.train_id, coaches.coach_code)`, `(fares.route_id, fares.seat_class_id, fares.effective_from)`.
- Inventory: `(seat_inventory.train_id, seat_inventory.travel_date, seat_inventory.coach_id, seat_inventory.seat_class_id)`.
- Booking: `booking_requests.idempotency_key`, `bookings.pnr` (nullable unique — no PNR before confirmation, D3), `seat_holds.booking_id`, `booking_passengers.(booking_id, passenger_sequence)`, `payments.provider_reference`, `booking_cancellations.booking_id`, `seat_releases.booking_id`.

**Check constraints**
- `seat_inventory`: `capacity >= 0`, `held_count >= 0`, `confirmed_count >= 0`, `available_count >= 0`, `held_count + confirmed_count + available_count = capacity`.
- `bookings`: `seat_count BETWEEN 1 AND <configured max>` (enforced with configured value in service plus DB check bound once K1/K11 resolved), `hold_expires_at IS NOT NULL` while status is `HELD`.
- `seat_holds`: `seats_held > 0`, `expires_at > created_at`.
- `seat_releases`: `seats_restored > 0`.
- `is_demo = true` enforced on railway data in MVP (K4).

**Indexes (performance target <500ms at 50–100 concurrent users)**
- `seat_inventory(train_id, travel_date, seat_class_id)` for search and lock ordering (always lock in consistent order to avoid deadlocks).
- `seat_holds(status, expires_at)` for expiry cleanup.
- `bookings(user_id, created_at DESC)` for ticket history; partial unique `bookings(pnr) WHERE pnr IS NOT NULL` if nullable unique is supplemented.
- `payments(booking_id)`, `refunds(booking_id)`, `audit_logs(created_at, actor_user_id)`.
- `schedules(train_id, effective_from, effective_to)` and `route_stops(route_id, stop_sequence)`.

## 4. Seat Inventory and Booking Consistency

1. **Hold (T1):** lock `seat_inventory` row(s) with `SELECT ... FOR UPDATE` (or conditional `UPDATE ... WHERE available_count >= :seat_count`), insert `booking_requests(idempotency_key)` first to block duplicate submissions, insert `bookings` + `booking_passengers` + `seat_holds`, decrement `available_count`, increment `held_count`. PostgreSQL docs note `SELECT FOR UPDATE` alone does not protect against later conflicting updates unless the row is actually updated — so perform the counter `UPDATE` inside the transaction.
2. **Confirm (T2):** lock booking/hold/inventory; reject if `expires_at < now()`; move `held_count → confirmed_count`; assign unique PNR; set `bookings.status = CONFIRMED`, `payments.status = SUCCEEDED`.
3. **Release (T3/T4):** guard on `seat_holds.status`; increment `available_count`, decrement `held_count`, mark hold `RELEASED`/`EXPIRED` once. Expiry handled lazily on read/write + periodic cleanup, no queue service.
4. **Cancellation (T5):** separate `cancellation_status`, `seat_release_status`, `refund_status`; unique `seat_releases.booking_id` guarantees restoration happens at most once; atomic with cancellation state change or atomic release scheduling (K2).
5. **Admin edits (T6):** guard against active holds/confirmed capacity; audit all changes (C6/DQ4).

## 5. Payment Data Relationships

- `BOOKINGS ||--o{ PAYMENTS`: a booking may have multiple payment attempts (e.g., failure then retry); only one `SUCCEEDED` payment should be enforced (partial unique index `payments(booking_id) WHERE status = 'SUCCEEDED'` — confirm with DQ5).
- `PAYMENTS ||--o{ REFUNDS`: refunds reference the payment being simulated-refunded; `REFUNDS` also links to `BOOKINGS` for status reporting.
- `BOOKING_CANCELLATIONS` ties cancellation, seat release, and refund states together without collapsing them into one status field (N3).
- Simulated provider stores no card/MFS credentials; `provider_reference` is a generated simulation ID, not a secret.

## 6. Unresolved Decisions Affecting Database Design

| ID | Design impact |
|---|---|
| K1, N2 | `booking_passengers.age` bounds and `gender` allowed values remain configuration-only, not CHECK-enforced, until approved |
| K2, DQ9 | Determines `seat_releases` timing and whether T5 schedules deferred release |
| K3, DQ7 | `idempotency_key` origin/replay and `bookings.pnr` format constraints |
| C2, DQ1, DQ2 | Whether `seat_inventory` needs a segment key `(origin_stop_id, destination_stop_id)` and/or per-seat rows instead of counts |
| C3, DQ5 | Booking state enum; possible `PAYMENT_UNKNOWN` state and reconciliation fields |
| C4, C5, K11 | Cancellation cutoff/refund columns, terminology, and timezone for `travel_date` comparisons |
| C6, DQ4 | Rules for admin edits to `seat_inventory`/`schedules` with active holds |
| K4 | Final DEMO DATA seed content and non-removable `is_demo` guarantee |
| K5, DQ11 | `audit_logs` retention execution and passenger data deletion/anonymization columns/workflows |
| — | Better Auth schema generation/migration details are finalized only after stack approval; no migration files written here |
