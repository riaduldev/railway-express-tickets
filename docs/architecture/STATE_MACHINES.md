# STATE_MACHINES.md — Booking, Payment and Refund State Machines

**Status:** Design proposal for approval. Based on `docs/database/DATABASE_DESIGN.md`, `docs/architecture/SYSTEM_ARCHITECTURE.md` (§6 Transaction Boundaries T1–T5), `docs/api/API_SPECIFICATION.md`, and `docs/planning/PROJECT_SPECIFICATION.md` (D2/D3/D4/N3, J3/J4/J5). No application code written.

Several state enums are **not yet approved** (C3, C5, K2). Where a value or transition is not grounded in an approved document, it is explicitly marked *(proposed; C3/C5 open)* rather than asserted.

## 1. Scope

This document defines the persisted states and allowed transitions for:

- `bookings.status` (booking lifecycle)
- `seat_holds.status` (pre-confirmation hold lifecycle)
- `payments.status` / `payments.outcome` (payment attempt outcome)
- `BOOKING_CANCELLATIONS` status columns: `cancellation_status`, `seat_release_status`, `refund_status` (separate N3 states)

## 2. Booking state machine (`bookings.status`)

Grounded states: `HELD`, `CONFIRMED`, `HOLD_RELEASED`, `CANCELLED`.

```mermaid
stateDiagram-v2
    [*] --> HELD : T1 hold created
    HELD --> CONFIRMED : T2 payment outcome SUCCESS
    HELD --> HOLD_RELEASED : T3 payment outcome FAILURE or CANCELLED
    CONFIRMED --> CANCELLED : T5 ticket cancellation permitted (policy + before departure)
```

Allowed transitions and conditions:

| From | To | Trigger | Condition |
|---|---|---|---|
| – | HELD | T1 creates hold | Booking request accepted; hold created with `expires_at` |
| HELD | CONFIRMED | T2 | Simulated payment outcome `SUCCESS`; hold not expired; seats moved held→confirmed; unique PNR issued |
| HELD | HOLD_RELEASED | T3 | Payment outcome `FAILURE` or `CANCELLED`; hold released once; no PNR |
| CONFIRMED | CANCELLED | T5 | Configured cancellation policy permits and departure has not passed |

Forbidden transitions (by design):

- `HELD → CONFIRMED` without a successful payment (D3).
- `HELD/CONFIRMED → HOLD_RELEASED` (no such path; hold expiry is a hold-level event, not a booking status change).
- `HOLD_RELEASED → HELD`, `CONFIRMED → HOLD_RELEASED`, `CANCELLED → anything` (terminal).

Open items (not asserted):

- Transition of `bookings.status` on hold expiry (T4) is not specified by an approved state model (C3). Candidate: booking becomes non-payable (e.g., `HOLD_RELEASED`), but this must be approved.
- Transition when ticket cancellation is not permitted (C4/K2/DQ9): booking stays `CONFIRMED`.

## 3. Seat hold state machine (`seat_holds.status`)

Grounded states: `HELD`, `CONVERTED`, `RELEASED`, `EXPIRED`.

```mermaid
stateDiagram-v2
    [*] --> HELD : T1 created
    HELD --> CONVERTED : T2 confirm (hold not expired)
    HELD --> RELEASED : T3 payment failure/cancellation
    HELD --> EXPIRED : T4 hold expired (lazy or cleanup)
```

Terminal states: `CONVERTED`, `RELEASED`, `EXPIRED` (each reached at most once).

Rules:

- `CONVERTED` is terminal: on confirm, `held_count` decreases and `confirmed_count` increases; the hold row records the conversion.
- `RELEASED` is terminal and unique per hold row: it fires at most once, whether by T3 or T5 seat release.
- `EXPIRED` is terminal and unique per hold row: fires at most once (idempotent cleanup).

Open item (C5): the exact label for "released because the booking was cancelled after confirmation" is not specified; it may be a separate `seat_releases` row (N3) rather than a change of an existing hold row.

## 4. Payment state machine (per booking; one row per attempt)

Grounded terminal states: `SUCCEEDED`, `FAILED`, `CANCELLED`. `PROCESSING` is transient (exists only while the synchronous simulated payment request is being handled; not persisted).

```mermaid
stateDiagram-v2
    [*] --> PROCESSING
    PROCESSING --> SUCCEEDED : outcome SUCCESS
    PROCESSING --> FAILED : outcome FAILURE
    PROCESSING --> CANCELLED : outcome CANCELLED
```

Terminal states are absorbing (no outgoing transitions).

Invariant (I3): at most one payment row per booking with status `SUCCEEDED`. A booking with a `SUCCEEDED` payment is `CONFIRMED` and cannot receive another successful payment.

Open item (DQ5): a `PAYMENT_UNKNOWN` / pending outcome state is not defined in MVP and must not be invented.

## 5. Refund and cancellation composite (N3 separate states)

`BOOKING_CANCELLATIONS` stores three independent status columns. Values below are **proposed**; the approved values are pending C5.

| Column | Proposed values | Notes |
|---|---|---|
| `cancellation_status` | `PENDING` → `CANCELLED` | Ticket cancellation recorded |
| `seat_release_status` | `PENDING` → `RELEASED` | Seat restoration timing open (K2/DQ9) |
| `refund_status` | `PENDING` → `PROCESSED` | Simulated refund (D4) |

Transitions (proposed, gated by C4 policy and K2/DQ9 release timing):

- On an approved ticket cancellation: `cancellation_status` → `CANCELLED`; `seat_release_status` → `RELEASED` (immediate) or scheduled (deferred, pending K2/DQ9); `refund_status` → `PROCESSED` (simulated refund recorded).
- The three states are independent fields; they must never be collapsed into a single status (N3).
- Repeated cancellation requests are idempotent: the existing row is returned; no duplicate restoration or refund.

## 6. Retry and failure behavior summary

| Scenario | Behavior |
|---|---|
| Client retries a booking request with the same `Idempotency-Key` and identical payload | Returns the stored result (`Idempotency-Replayed: true`); no duplicate booking or hold |
| Same key, different payload | `409 IDEMPOTENCY_PAYLOAD_MISMATCH` |
| Retry after hold expiry | `409 HOLD_EXPIRED`; seats not resurrected |
| Client retries a payment with the same `Idempotency-Key` | Returns the stored payment result; no double confirmation, no second PNR |
| Payment `FAILURE` / `CANCELLED` | Booking → `HOLD_RELEASED`; seats released once; no PNR |
| Repeated cancellation request | Returns existing cancellation/seat-release/refund states; no duplicate restoration or refund |
| Transaction abort (constraint/serialization/crash) | Full rollback; retry with the same idempotency key is safe |

## 7. Open decisions affecting these state machines

| ID | Impact |
|---|---|
| C3 | Exact booking state enum and pre-confirmation reference (affects whether `HOLD_RELEASED` is the terminal state after expiry) |
| C5 | Valid values for `cancellation_status`, `seat_release_status`, `refund_status` |
| K2, DQ9 | Whether seat release on cancellation is immediate or deferred (affects `seat_release_status` timing) |
| DQ5 | Possible payment `UNKNOWN` outcome (not in MVP) |
| C4 | Cancellation cutoff/refund formula (affects T5 policy checks and refund status transitions) |
