# API_SPECIFICATION.md — Railway Ticket Booking Platform

**Status:** Design proposal for approval. Based on `docs/planning/PROJECT_SPECIFICATION.md`, `docs/architecture/SYSTEM_ARCHITECTURE.md`, and `docs/database/DATABASE_DESIGN.md`. No endpoints implemented. All responses represent fictional **DEMO DATA** simulation; no official railway policies or real payments. Business-policy IDs (K1–K11, C1–C9, DQ1–DQ11) reference `docs/planning/OPEN_QUESTIONS.md` and remain unresolved where noted.

## 1. Global Conventions

- **Base URL:** `/api` (Next.js Route Handlers; unversioned for MVP, a `/v1` prefix may be introduced before any public release). Better Auth mounts natively at `/api/auth/*` (§3).
- **Content type:** `application/json; charset=utf-8` for all requests and responses.
- **Time format:** ISO 8601 UTC timestamps (`2026-12-27T10:15:00Z`); `travelDate` is `YYYY-MM-DD`. Timezone for departure/cutoff comparisons is unresolved (K11/DQ6).
- **Identifiers:** UUIDs for all resource IDs; `pnr` is a string generated only after confirmed payment (D3, format pending DQ7).
- **DEMO DATA requirement (N5/K4):** Every response includes `meta.demo: true` and `meta.demoNotice`. All user-facing ticket/search payloads carry the non-official disclaimer. Admin endpoints cannot remove DEMO DATA labeling.
- **Validation source (N2):** Frontend and backend use the same rules returned by `GET /api/config/validation`. No allowed gender values or age limits are invented — these fields remain `null`/empty until K1 is approved.

### 1.1 Success response format

Single resource:
```json
{
  "data": { "id": "uuid", "...": "..." },
  "meta": {
    "requestId": "uuid",
    "timestamp": "2026-12-27T10:15:00Z",
    "demo": true,
    "demoNotice": "DEMO DATA — Fictional simulation. Not Bangladesh Railway data."
  }
}
```

List response (adds `pagination`):
```json
{
  "data": [ "...", "..." ],
  "pagination": { "page": 1, "pageSize": 20, "totalItems": 42, "totalPages": 3 },
  "meta": { "requestId": "uuid", "timestamp": "...", "demo": true, "demoNotice": "..." }
}
```

### 1.2 Error response format

```json
{
  "error": {
    "code": "INSUFFICIENT_AVAILABILITY",
    "message": "The selected journey no longer has enough seats available.",
    "details": [
      { "field": "passengers", "issue": "Exceeds configured maximum of 4 passengers" }
    ]
  },
  "meta": { "requestId": "uuid", "timestamp": "...", "demo": true, "demoNotice": "..." }
}
```

- `message` is a safe, user-facing string; **never** include stack traces, SQL, secrets, tokens, or internal paths (AGENTS.md, N4).
- `details` is present for `VALIDATION_ERROR` (field-level issues) and omitted otherwise.
- Status codes: `200` OK, `201` Created, `400` `VALIDATION_ERROR`, `401` `UNAUTHENTICATED`, `403` `FORBIDDEN`, `404` `NOT_FOUND` (also used for cross-user resource lookups to prevent enumeration), `409` state/business conflict, `422` `BUSINESS_RULE_VIOLATION`, `429` `RATE_LIMITED`, `500` `INTERNAL_ERROR` (generic message).
- Error code catalogue: `VALIDATION_ERROR`, `UNAUTHENTICATED`, `FORBIDDEN`, `STAFF_APPROVAL_REQUIRED`, `NOT_FOUND`, `INSUFFICIENT_AVAILABILITY`, `HOLD_EXPIRED`, `BOOKING_NOT_PAYABLE`, `PAYMENT_ALREADY_SUCCEEDED`, `IDEMPOTENCY_KEY_REQUIRED`, `IDEMPOTENCY_PAYLOAD_MISMATCH`, `CANCELLATION_NOT_PERMITTED`, `DEPARTURE_PASSED`, `DEMO_LABEL_IMMUTABLE`, `INVENTORY_CONSTRAINT_VIOLATION`, `RATE_LIMITED`, `INTERNAL_ERROR`.

### 1.3 Pagination, filtering, sorting

- `page` (integer ≥ 1, default `1`), `pageSize` (integer 1–100, default `20`; out-of-range → `VALIDATION_ERROR`).
- `sort` uses a documented allowlist per endpoint as `field:asc|desc`; unknown fields → `VALIDATION_ERROR`.
- Filters are exact-match unless documented as substring (`q`) or range (`from`/`to`). Unknown query parameters are ignored (or rejected with `VALIDATION_ERROR` — choose one during implementation; recommended: reject on admin endpoints, ignore elsewhere).
- Empty results return `200` with `"data": []`, never invented results (J1).

### 1.4 Ownership and permission rules

- **Passenger:** read/create/pay/cancel only bookings where `bookings.user_id = session.user.id`; PNR lookup of another user's booking → `404 NOT_FOUND` without data leakage (J6).
- **Staff:** inactive until `staff_approvals.status = APPROVED` (D6/J7) → `403 STAFF_APPROVAL_REQUIRED` otherwise. Assigned schedules and booking-assistance scope pending C7; until approved, staff endpoints are not exposed.
- **Admin:** full management within bounds pending C8; cannot disable DEMO DATA mode (K4/N5). All admin mutations are audited (N4).
- **Guest:** only `GET /api/config/validation`, `GET /api/health`, and read-only catalogue/search endpoints **if** C1 approves guest search. Until C1 is resolved, all read endpoints except health/config require authentication (conservative default).
- **Idempotency (N1/K3):** `Idempotency-Key` header required on `POST /api/bookings` and `POST /api/bookings/{id}/payments`. Replay with same key and identical payload returns the stored result (`200`, `Idempotency-Replayed: true`); same key with different payload → `409 IDEMPOTENCY_PAYLOAD_MISMATCH`. Duplicate detection **never** rejects solely on matching passenger names or journey details.

## 2. Endpoint Overview

| Area | Endpoints | Access |
|---|---|---|
| Health / config | `GET /api/health`, `GET /api/config/validation`, `GET /api/me` | Public / Public / Authenticated |
| Auth | `/api/auth/*` (Better Auth) | Mixed |
| Stations, trains, routes, schedules, classes, coaches, fares | `GET` collections & by ID | Auth (C1 pending) |
| Search & availability | `GET /api/seats/availability` | Auth (C1 pending) |
| Bookings | `POST /api/bookings`, `GET /api/bookings`, `GET /api/bookings/{id}` | Passenger / Staff (C7) |
| Tickets | `GET /api/tickets/{pnr}` | Owner |
| Payments | `POST /api/bookings/{id}/payments`, `GET .../payments`, `GET /api/payments/{id}` | Owner / Staff / Admin |
| Cancellations & refunds | `POST /api/bookings/{id}/cancellation`, `GET .../cancellation`, `GET /api/refunds/{id}` | Owner / Staff / Admin |
| Administration | `/api/admin/*` | Admin |

## 3. Authentication (Better Auth, D5/FR-9)

Better Auth native routes at `/api/auth/*` use its documented request/response shape (cookie-based DB session; `cookieCache` disabled per `TECH_STACK_DECISIONS.md §3.3`). These are the only endpoints not wrapped in the §1.1 envelope; no Better Auth internals are modified.

| Method & URL | Purpose / access | Parameters & body | Success | Errors |
|---|---|---|---|---|
| `POST /api/auth/sign-up/email` | Register account (Public); creates `PASSENGER` role | `{ email, password, name }` | `200` session cookie + user | `400` invalid input/weak password, `409` email exists (non-enumerating where applicable) |
| `POST /api/auth/sign-in/email` | Sign in (Public) | `{ email, password }` | `200` session cookie + user | `401` invalid credentials; `403 STAFF_APPROVAL_REQUIRED` if role is `STAFF` and approval ≠ `APPROVED` |
| `POST /api/auth/sign-out` | Revoke current DB session (Authenticated) | Cookie | `200` | `401` |
| `POST /api/auth/request-password-reset` | Request reset (Public) | `{ email, redirectTo? }` | `200` generic success (no account enumeration) | `429` rate limit; delivery channel pending C9 |
| `POST /api/auth/reset-password` | Complete reset (Public, token in body) | `{ token, newPassword }` | `200`; revokes other sessions (J2) | `400` invalid/expired token |
| `GET /api/auth/get-session` | Current session (Public; `null` if none) | — | `200` session or `null` | — |
| `GET /api/me` | Envelope-wrapped profile, role, `staffApprovalStatus`, `demo: true` (Authenticated) | — | `200` | `401` |

Password hashing, reset tokens, and session tokens are handled by Better Auth; passwords/tokens are never logged (N4). MFA is out of scope.

## 4. Configuration and Health

### `GET /api/health`
- **Purpose/access:** Liveness check (Public). Returns `{ status: "ok" }` only — no DB version, connection strings, or internal diagnostics.
- **Success:** `200` envelope with `data: { status: "ok" }`.

### `GET /api/config/validation`
- **Purpose/access:** Exposes the single shared validation contract for frontend and backend (N2/FR-3/FR-13); Public.
- **Success `200` `data`:**
```json
{
  "maxPassengersPerBooking": 4,
  "bookingWindowDays": 30,
  "holdDurationMinutes": 10,
  "passengerName": { "minLength": 1, "maxLength": 100, "pattern": null },
  "age": { "min": null, "max": null, "approvalPending": true },
  "gender": { "allowedValues": [], "approvalPending": true },
  "currency": "BDT",
  "timezone": null,
  "demoMode": true,
  "demoNotice": "DEMO DATA — Fictional simulation. Not Bangladesh Railway data."
}
```
> Values `4`, `30`, `10` are approved configurable defaults (K11 bounds pending). `age`, `gender`, `timezone`, and `currency` are not invented policies; `null`/empty/`approvalPending` reflect K1/K11. `currency` is display-only for fictional fares, pending K4 seed approval.

### `GET /api/me`
- **Purpose/access:** Current user's profile and role state (Authenticated).
- **Success `200` `data`:** `{ id, email, name, role, staffApprovalStatus: "NONE" | "PENDING" | "APPROVED" | "REJECTED" }`.
- **Errors:** `401 UNAUTHENTICATED`.

## 5. Railway Data Catalogue (DEMO DATA, D1/N5/K4)

All catalogue `GET`s: access Authenticated (Public only if C1 approves guest access); pagination + `q`/code filters; responses always include `isDemo: true` and `demoNotice`. All catalogue mutations are Admin-only, create/update only (no destructive deletes per AGENTS.md), enforce `isDemo = true` immutability (`409 DEMO_LABEL_IMMUTABLE` if attempted otherwise), and write an audit log (J7).

### 5.1 Stations
| Method & URL | Purpose / access | Parameters / body | Success | Errors |
|---|---|---|---|---|
| `GET /api/stations` | List stations | `q`, `code`, `page`, `pageSize`, `sort=code:asc\|name:asc` | `200` paginated `Station[]` (`id, code, name, isDemo`) | `400` |
| `GET /api/stations/{stationId}` | Station detail | UUID path | `200` `Station` | `404` |
| `POST /api/admin/stations` | Create station (Admin) | `{ code, name }` | `201` `Station` | `400`, `409` duplicate code, `403` |
| `PATCH /api/admin/stations/{stationId}` | Update name (Admin) | `{ name }` (`code` immutable once referenced) | `200` `Station` | `400`, `404`, `409` |

### 5.2 Trains
| Method & URL | Purpose / access | Parameters / body | Success | Errors |
|---|---|---|---|---|
| `GET /api/trains` | List trains | `q`, `code`, `page`, `pageSize`, `sort=code:asc\|name:asc` | `200` paginated `Train[]` (`id, code, name, isDemo`) | `400` |
| `GET /api/trains/{trainId}` | Train detail | UUID path | `200` `Train` | `404` |
| `POST /api/admin/trains` | Create train (Admin) | `{ code, name }` | `201` `Train` | `400`, `409` duplicate code, `403` |
| `PATCH /api/admin/trains/{trainId}` | Update train (Admin) | `{ name }` | `200` `Train` | `400`, `404`, `403` |

> Fictional train codes must not be presented as Bangladesh Railway numbers (N5); final seed content awaits K4.

### 5.3 Routes and Route Stops
| Method & URL | Purpose / access | Parameters / body | Success | Errors |
|---|---|---|---|---|
| `GET /api/routes` | List routes | `trainId`, `originStationId`, `destinationStationId`, `page`, `pageSize` | `200` paginated `Route[]` (`id, trainId, originStationId, destinationStationId, isDemo`) | `400` |
| `GET /api/routes/{routeId}` | Route with ordered stops | UUID path | `200` `Route` + `stops: [{ stopSequence, stationId, arrivalTime, departureTime }]` | `404` |
| `POST /api/admin/routes` | Create route (Admin) | `{ trainId, originStationId, destinationStationId, stops: [...] }` | `201` `Route` with stops | `400`, `404` FK, `409` duplicate route/stop sequence, `403` |
| `PATCH /api/admin/routes/{routeId}` | Update route endpoints (Admin) | `{ originStationId?, destinationStationId? }` | `200` `Route` | `400`, `404`, `409` if holds/bookings exist (C6) |
| `PUT /api/admin/routes/{routeId}/stops` | Replace ordered stops (Admin) | `{ stops: [{ stopSequence, stationId, arrivalTime, departureTime }] }` | `200` `Route` with stops | `400`, `404`, `409` if referenced by active holds/bookings |

### 5.4 Schedules
| Method & URL | Purpose / access | Parameters / body | Success | Errors |
|---|---|---|---|---|
| `GET /api/schedules` | List schedules | `trainId`, `routeId`, `active`, `fromDate`, `toDate`, `page`, `pageSize`, `sort=effectiveFrom:asc` | `200` paginated `Schedule[]` (`id, trainId, routeId, effectiveFrom, effectiveTo, runningDays, active`) | `400` |
| `GET /api/schedules/{scheduleId}` | Schedule detail | UUID path | `200` `Schedule` | `404` |
| `GET /api/staff/schedules` | **Reserved** — assigned-schedule view (Staff, C7) | `date`, `page`, `pageSize` | Not exposed until C7 defines assignment scope | `403 STAFF_APPROVAL_REQUIRED` / C7 pending |
| `POST /api/admin/schedules` | Create schedule (Admin) | `{ trainId, routeId, effectiveFrom, effectiveTo, runningDays: number[], active: true }` | `201` `Schedule` | `400`, `404`, `409` overlap, `403` |
| `PATCH /api/admin/schedules/{scheduleId}` | Update schedule (Admin) | `{ effectiveFrom?, effectiveTo?, runningDays?, active? }` | `200` `Schedule`; **never** silently invalidates existing holds/confirmed bookings (C6/DQ4) | `400`, `404`, `409` conflict with active holds/bookings |

### 5.5 Seat classes, coaches, fares
| Method & URL | Purpose / access | Parameters / body | Success | Errors |
|---|---|---|---|---|
| `GET /api/seat-classes` | List classes | `q`, `code`, `page`, `pageSize` | `200` paginated `SeatClass[]` (`id, code, name`) | `400` |
| `GET /api/coaches` | List coaches | `trainId`, `seatClassId`, `page`, `pageSize` | `200` paginated `Coach[]` (`id, trainId, seatClassId, coachCode`) | `400` |
| `GET /api/fares` | List seeded fares | `routeId`, `seatClassId`, `travelDate`, `page`, `pageSize` | `200` paginated `Fare[]` (`id, routeId, seatClassId, amount, currency, effectiveFrom, effectiveTo`) | `400` |
| `POST /api/admin/seat-classes`, `PATCH /api/admin/seat-classes/{id}` | Manage classes (Admin) | `{ code, name }` / `{ name }` | `201`/`200` | `400`, `409`, `403` |
| `POST /api/admin/coaches`, `PATCH /api/admin/coaches/{id}` | Manage coaches (Admin) | `{ trainId, seatClassId, coachCode }` / `{ seatClassId? }` | `201`/`200` | `400`, `404`, `409`, `403` |
| `POST /api/admin/fares`, `PATCH /api/admin/fares/{id}` | Manage fares (Admin) | `{ routeId, seatClassId, amount, currency, effectiveFrom, effectiveTo? }` / `{ amount?, effectiveTo? }` | `201`/`200` | `400`, `404`, `409`, `403` |

## 6. Seat Inventory and Journey Search

### `GET /api/seats/availability` (FR-2/J1)
- **Purpose/access:** Search DEMO DATA journeys by origin, destination, date, and passenger count; returns schedule, coach/class availability, and fare. Access: Authenticated pending C1.
- **Query parameters (all required):** `originStationId` (UUID), `destinationStationId` (UUID, ≠ origin), `travelDate` (`YYYY-MM-DD`, within configured booking window of 30 days default), `passengers` (integer 1..`maxPassengersPerBooking` from config).
- **Success `200` `data`:**
```json
{
  "travelDate": "2027-01-15",
  "originStationId": "uuid",
  "destinationStationId": "uuid",
  "passengers": 2,
  "journeys": [
    {
      "train": { "id": "uuid", "code": "DEMO-101", "name": "Fictional Express" },
      "route": { "id": "uuid", "originStationId": "uuid", "destinationStationId": "uuid" },
      "departureTime": "08:30",
      "arrivalTime": "13:45",
      "options": [
        {
          "coachId": "uuid",
          "coachCode": "D1",
          "seatClassId": "uuid",
          "seatClassName": "Fictional Class",
          "availableCount": 18,
          "farePerPassenger": { "amount": "450.00", "currency": "BDT" },
          "totalFare": { "amount": "900.00", "currency": "BDT" }
        }
      ]
    }
  ],
  "demoNotice": "DEMO DATA — Fictional simulation. Not Bangladesh Railway data."
}
```
- **Errors:** `400 VALIDATION_ERROR` (invalid UUID/date, origin = destination, passengers outside configured range, date outside configured window → `422 BUSINESS_RULE_VIOLATION`); `404` if station not found; `200` with empty `journeys` when nothing matches. Never fabricate journeys. Segment-level availability vs. whole-train inventory is unresolved (DQ1); current shape reflects approved `(train, date, coach, class)` key (D2).

### Admin inventory management (T6)
| Method & URL | Purpose / access | Parameters / body | Success | Errors |
|---|---|---|---|---|
| `GET /api/admin/inventory` | Inspect counts (Admin; Staff read-only if C7) | `trainId`, `travelDate`, `coachId`, `seatClassId`, `page`, `pageSize` | `200` paginated `SeatInventory[]` (`id, trainId, travelDate, coachId, seatClassId, capacity, heldCount, confirmedCount, availableCount, version`) | `400`, `403` |
| `POST /api/admin/inventory` | Create dated inventory row (Admin) | `{ trainId, travelDate, coachId, seatClassId, capacity }` | `201` `SeatInventory` | `400`, `404`, `409` duplicate key, `403` |
| `PATCH /api/admin/inventory/{inventoryId}` | Adjust capacity (Admin) | `{ capacity, version }` (optimistic concurrency; must satisfy `capacity >= heldCount + confirmedCount`) | `200` `SeatInventory`; audited | `400`, `404`, `409 INVENTORY_CONSTRAINT_VIOLATION` (C6 guardrails) |

## 7. Bookings and Holds (D2/N1/N3/FR-4)

### `POST /api/bookings`
- **Purpose/access:** Atomically create a timed seat hold for a journey (Passenger on own behalf; Staff booking assistance scope pending C7).
- **Headers:** `Idempotency-Key: <client-generated unique key>` (required; origin pending K3). `Content-Type: application/json`.
- **Body:**
```json
{
  "trainId": "uuid",
  "travelDate": "2027-01-15",
  "originStationId": "uuid",
  "destinationStationId": "uuid",
  "coachId": "uuid",
  "seatClassId": "uuid",
  "passengers": [
    { "name": "Fictional Passenger", "age": 30, "gender": "<configured value>" }
  ]
}
```
- **Validation & ownership rules:**
  - Authenticated user only; `bookings.user_id` is always taken from the DB session, never the body.
  - `passengers.length` between `1` and configured `maxPassengersPerBooking` (default 4).
  - Passenger `name`, `age`, `gender` validated exclusively against `GET /api/config/validation` (K1/N2 — no invented gender values or age bounds).
  - `travelDate` within configured booking window (default 30 days); journey must match a seeded route/schedule/seat inventory row and fare.
  - Atomic transaction T1: insert unique `booking_requests.idempotency_key`, lock/conditional-update `seat_inventory`, create `bookings` (`HELD`), `booking_passengers`, `seat_holds` with `expires_at`.
  - **N1:** Never reject on matching passenger names or journey details; duplicate control is idempotency-key-only (broader policy pending).
- **Success `201` `data`:** `{ bookingId, status: "HELD", seatCount, totalFare: { amount, currency }, holdExpiresAt, demoNotice }` — **no PNR before confirmed payment** (D3/C3).
- **Idempotent replay `200`** with same `Idempotency-Key` and identical payload: returns stored booking state with header `Idempotency-Replayed: true`; if the hold has already expired, returns `409 HOLD_EXPIRED` — replay after expiry cannot resurrect seats (J4).
- **Errors:** `400 VALIDATION_ERROR` (body/header missing or invalid), `401`, `409 IDEMPOTENCY_PAYLOAD_MISMATCH`, `409 INSUFFICIENT_AVAILABILITY`, `422 BUSINESS_RULE_VIOLATION` (config limits/window), `429 RATE_LIMITED`, `500 INTERNAL_ERROR`.

### `GET /api/bookings`
- **Purpose/access:** List bookings — Passenger: own only; Staff: approved scope (C7); Admin: all within C8.
- **Query:** `status`, `fromDate`, `toDate`, `travelDate`, `page`, `pageSize`, `sort=createdAt:desc|travelDate:asc`.
- **Success `200`:** paginated `BookingSummary[]` (`bookingId, status, pnr (nullable), trainId, travelDate, originStationId, destinationStationId, seatCount, totalFare, holdExpiresAt, createdAt, demoNotice`).
- **Errors:** `400`, `401`, `403`.

### `GET /api/bookings/{bookingId}`
- **Purpose/access:** Full booking detail — owner only (Staff/Admin within C7/C8 scope).
- **Success `200` `data`:** booking fields plus `passengers[]`, `seatHold` (`status, expiresAt`), `payments[]`, `cancellation` (nullable, with separate `cancellationStatus`, `seatReleaseStatus`, `refundStatus`), `refunds[]`, `demoNotice`.
- **Errors:** `401`, `404 NOT_FOUND` (including another user's booking — no enumeration), `403` for out-of-scope staff/admin.

## 8. Tickets (D3/FR-7/J6)

### `GET /api/tickets/{pnr}`
- **Purpose/access:** Retrieve printable ticket data for a **confirmed** booking; owner only (Staff/Admin scope pending C7/C8).
- **Path:** `pnr` (string, format pending DQ7).
- **Success `200` `data`:** `{ pnr, status: "CONFIRMED", journey: { trainCode, trainName, travelDate, originStation, destinationStation, departureTime, arrivalTime, coachCode, seatClassName }, passengers: [{ name, age, gender }], totalFare, issuedAt, demoNotice, disclaimer: "DEMO DATA — Not an official Bangladesh Railway ticket." }`. Ticket content details pending C2.
- **Errors:** `401`, `404 NOT_FOUND` (unknown PNR or belonging to another user — no data leakage), `409` if booking exists but is not confirmed (no PNR issued before confirmation).
- **Printable view:** UI renders this payload as an accessible print layout (WCAG 2.1 AA); no separate PDF/export endpoint in MVP.

## 9. Simulated Payments (D3/FR-5/DQ5)

### `POST /api/bookings/{bookingId}/payments`
- **Purpose/access:** Submit a simulated payment outcome for an owned `HELD` booking (Passenger; Staff scope pending C7). No gateway, credentials, or real funds.
- **Headers:** `Idempotency-Key` (required; prevents double submit).
- **Body:** `{ "outcome": "SUCCESS" | "FAILURE" | "CANCELLED" }`. A `"PENDING"/"UNKNOWN"` outcome is **not** defined in MVP (DQ5). `CANCELLED` here means *payment cancellation* (pre-confirmation hold release), distinct from *ticket cancellation* (C5).
- **Success `201`:**
  - `outcome = SUCCESS` (T2): `{ payment: { id, status: "SUCCEEDED", outcome: "SUCCESS", amount, currency, completedAt }, booking: { bookingId, status: "CONFIRMED", pnr }, demoNotice }`; hold converted to confirmed seats, unique PNR assigned.
  - `outcome = FAILURE | CANCELLED` (T3): `{ payment: { id, status: "FAILED" | "CANCELLED", ... }, booking: { bookingId, status: "HOLD_RELEASED" }, demoNotice }`; seats released once, **no PNR**.
- **Errors:** `400 VALIDATION_ERROR`, `401`, `404` (not owner), `409 HOLD_EXPIRED`, `409 BOOKING_NOT_PAYABLE` (booking not `HELD`), `409 PAYMENT_ALREADY_SUCCEEDED`, `409 IDEMPOTENCY_PAYLOAD_MISMATCH`, `429`, `500`.

### `GET /api/bookings/{bookingId}/payments`
- **Purpose/access:** List payment attempts for an owned booking (Owner / Staff / Admin within scope).
- **Query:** `status`, `page`, `pageSize`, `sort=completedAt:desc`.
- **Success `200`:** paginated `Payment[]` (`id, bookingId, provider: "SIMULATED", status, outcome, amount, currency, providerReference, completedAt`). `providerReference` is a generated simulation ID, not a secret.

### `GET /api/payments/{paymentId}`
- **Purpose/access:** Single payment attempt (Owner of linked booking / Staff / Admin within scope).
- **Success `200`:** `Payment` + `demoNotice`. **Errors:** `401`, `404`, `403`.

## 10. Ticket Cancellation, Seat Release and Refunds (D4/N3/FR-8)

### `POST /api/bookings/{bookingId}/cancellation`
- **Purpose/access:** Cancel a confirmed booking whose configured policy permits cancellation before departure (owner only; Staff/Admin bounds pending C7/C8). No ticket modification endpoint exists (out of scope).
- **Body:** none (no invented fields). Repeated calls with the same booking are idempotent via unique `booking_cancellations.booking_id` — return existing states with `200`, never restore seats twice (N3/J5).
- **Validation/rules:** booking must be `CONFIRMED`; departure must not have passed (`409 DEPARTURE_PASSED`); configured cancellation cutoff and policy must permit it (`409 CANCELLATION_NOT_PERMITTED`, C4). Atomic cancellation state change + inventory update/release scheduling (T5); separate `cancellation_status`, `seat_release_status`, `refund_status` (N3).
- **Success `200`** (or `202` if deferred seat release is approved under K2/DQ9):
```json
{
  "data": {
    "bookingId": "uuid",
    "cancellationStatus": "CANCELLED",
    "seatReleaseStatus": "RELEASED",
    "refundStatus": "PENDING",
    "refundId": "uuid",
    "demoNotice": "DEMO DATA — Fictional simulation. Not Bangladesh Railway data."
  }
}
```
- **Errors:** `400`, `401`, `404`, `409 DEPARTURE_PASSED`, `409 CANCELLATION_NOT_PERMITTED`, `429`, `500`.

### `GET /api/bookings/{bookingId}/cancellation`
- **Purpose/access:** Read separate cancellation, seat release, and refund states (Owner / Staff / Admin within scope).
- **Success `200`:** `Cancellation` (`bookingId, cancellationStatus, seatReleaseStatus, refundStatus, requestedAt, decidedAt, demoNotice`); `404` if no cancellation recorded.

### `GET /api/refunds/{refundId}` and `GET /api/bookings/{bookingId}/refunds`
- **Purpose/access:** Simulated refund status, linked to `payment_id` and `booking_id` (Owner / Staff / Admin within scope).
- **Success `200`:** `Refund` (`id, bookingId, paymentId, status, amount, currency, processedAt, demoNotice`), or paginated list for the booking.
- **Errors:** `401`, `404`, `403`.

## 11. Administration (D6/FR-10/J7, C6–C8/K4/K5)

All `/api/admin/*` endpoints require `ADMIN`, enforce audit logging with sanitized metadata (N4), and never accept or store secrets in logs. Destructive deletes are not exposed (AGENTS.md).

| Method & URL | Purpose | Parameters / body | Success | Errors |
|---|---|---|---|---|
| `GET /api/admin/users` | List users & approval state | `role`, `staffApprovalStatus`, `q`, `page`, `pageSize`, `sort=createdAt:desc` | `200` paginated `AdminUser[]` (`id, email, name, role, staffApprovalStatus, createdAt`) | `400`, `403` |
| `PATCH /api/admin/users/{userId}/role` | Change role (T7) | `{ role: "PASSENGER" \| "STAFF" \| "ADMIN" }` | `200` `AdminUser`; audited | `400`, `404`, `403`, `409` if demoting self/last admin (technical guardrail, C8) |
| `POST /api/admin/users/{userId}/staff-approval` | Approve/reject staff (T7) | `{ decision: "APPROVE" \| "REJECT" }` | `200` `AdminUser` + `staffApprovalStatus`; audited; effective immediately (no session cache) | `400`, `404`, `403`, `409` if already decided |
| `GET /api/admin/bookings` | Manage/view bookings | `status`, `travelDate`, `pnr`, `userId`, `page`, `pageSize` | `200` paginated `BookingSummary[]` | `400`, `403` |
| `PATCH /api/admin/bookings/{bookingId}` | **Reserved — not exposed in MVP** | Admin override fields pending C8 | — | `403 FORBIDDEN` until C8 is approved |
| `GET /api/admin/settings` | Read configurable rules | — | `200` `{ settings: [{ key, value, scope, updatedAt }], demoModeLocked: true }` | `403` |
| `PATCH /api/admin/settings` | Update allowlisted rules (FR-13) | `{ settings: [{ key, value }] }` | `200` updated settings; audited; **cannot** set `DEMO_MODE=false` or alter DEMO DATA labeling (`409 DEMO_LABEL_IMMUTABLE`, K4/N5) | `400`, `403`, `409` |
| `GET /api/admin/audit-logs` | Read append-only audit log | `actorUserId`, `action`, `entityType`, `entityId`, `from`, `to`, `page`, `pageSize`, `sort=createdAt:desc` | `200` paginated `AuditLog[]` (`id, actorUserId, action, entityType, entityId, metadata, createdAt`); sanitized metadata only; retention configurable (12-month proposed default, K5) | `400`, `403` |

## 12. Security, Rate Limiting and Error Handling Rules

- **Server-side authorization:** every non-public handler calls `identity.getSession()` → `requireRole()` before any service call (architecture §4). Client-side role hiding is not security.
- **Rate limiting (D7):** Better Auth built-in limits on `/api/auth/*`; additional per-route limits on `POST /api/bookings`, `POST /api/bookings/{id}/payments`, and `POST /api/bookings/{id}/cancellation`. Numeric limits are not invented here — configured technical values pending implementation review. Exceeded → `429 RATE_LIMITED` with `Retry-After`.
- **CSRF/cookies:** SameSite secure cookies + origin checks on all state-changing requests.
- **Input validation:** strict parsing of path/query/body; parameterized DB access only; unknown fields rejected on mutation endpoints; `details` in `VALIDATION_ERROR` never echoes secrets.
- **Logging:** `requestId` returned for correlation; never log passwords, session tokens, reset tokens, or simulated payment secrets (N4). Internal errors map to generic `500 INTERNAL_ERROR`.
- **Performance target:** normal API responses <500ms at 50–100 concurrent users (D7/J8).

## 13. Unresolved Decisions Blocking API Finalization

| ID | Affected endpoints | What is unresolved |
|---|---|---|
| K1, N2 | `POST /api/bookings`, `GET /api/config/validation` | Allowed gender values, age limits, gating of booking launch |
| K2, DQ9 | `POST /api/bookings/{id}/cancellation`, `GET .../cancellation` | Immediate vs. deferred seat release (200 vs. 202) and release scheduling |
| K3, DQ7 | `POST /api/bookings`, `GET /api/tickets/{pnr}` | Idempotency key origin/replay semantics; PNR format; broader duplicate policy |
| C1 | All read-only catalogue/search endpoints | Guest vs. login-required access |
| C2, DQ1, DQ2 | `GET /api/seats/availability`, `POST /api/bookings`, `GET /api/tickets/{pnr}` | Count vs. seat-number allocation; segment vs. whole-train inventory; printable ticket fields |
| C3, DQ5 | `POST /api/bookings`, `POST /api/bookings/{id}/payments` | Booking state model, pre-confirmation reference, payment `UNKNOWN` outcome handling |
| C4, C5 | `POST /api/bookings/{id}/cancellation`, `POST .../payments` | Cancellation cutoff/refund formula; payment-cancellation vs. ticket-cancellation terminology |
| C6, DQ4 | `PATCH /api/admin/schedules/{id}`, `PATCH /api/admin/inventory/{id}`, `PUT /api/admin/routes/{id}/stops` | Guardrails for admin edits with active holds/confirmed bookings |
| C7 | `/api/staff/schedules`, staff booking assistance, staff-scoped reads | Staff assignment and scope |
| C8 | `PATCH /api/admin/bookings/{id}`, `GET /api/admin/bookings`, admin-scoped reads | Admin booking override bounds |
| C9 | `POST /api/auth/request-password-reset` | Reset delivery channel and token lifetime |
| K4, K5, K11, DQ11 | `GET /api/config/validation`, `PATCH /api/admin/settings`, `GET /api/admin/audit-logs` | Final DEMO DATA content, bounds of configurable defaults, timezone, legal retention and disclaimers |
