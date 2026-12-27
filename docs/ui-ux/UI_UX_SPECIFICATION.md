# UI_UX_SPECIFICATION.md — Railway Ticket Booking Platform

**Status:** Design proposal for approval. Based on `docs/planning/PROJECT_SPECIFICATION.md`, `docs/api/API_SPECIFICATION.md`, and `docs/planning/OPEN_QUESTIONS.md`. No components implemented. The product is a **DEMO DATA simulation**; every user-facing view, ticket, and printable output must carry a non-removable DEMO DATA / non-official notice (N5/K4). No official Bangladesh Railway schedules, fares, train numbers, or policies are represented.

## 1. Scope and Principles

- **Scope:** Web UI for Next.js App Router (§3 of `SYSTEM_ARCHITECTURE.md`), targeting WCAG 2.1 AA (FR-12/D7/N4).
- **Principles:** Beginner-readable layouts and copy; server-authoritative validation mirrored by client-side feedback from `GET /api/config/validation` (N2); no invented business rules; no invented features outside FR-1–FR-13.
- **Explicitly not in UI (out of scope unless approved):** individual seat-number selection or seat maps (C2/DQ2), ticket modification, MFA, waitlist/RAC/quotas, notifications, analytics, multi-leg journeys, dark mode, real payment forms/card inputs, admin booking overrides (C8), staff schedule/booking-assistance screens until C7 is resolved.

## 2. Public Pages and Navigation

### 2.1 Site map

```
Global shell (persistent DEMO DATA banner + header + skip link + footer disclaimer)
├── /                       Home / DEMO DATA notice + primary actions
├── /login                  Sign in (FR-9)
├── /register               Create account (FR-9)
├── /request-password-reset Request reset link (FR-9; delivery pending C9)
├── /reset-password         Complete reset with token (FR-9/J2)
├── /search                 Journey search (FR-2/J1; public only if C1 approves)
├── /bookings/new           Passenger & coach/class selection + hold (FR-3/FR-4)
├── /bookings               My bookings (Passenger; role-scoped)
├── /bookings/[id]          Booking detail: hold, payment, cancellation, refund states
├── /tickets/[pnr]          Confirmed ticket view + print layout (FR-7/J6)
├── /staff/...              RESERVED — not rendered until C7 defines scope
└── /admin/...              Admin dashboards (§4.3)
```

### 2.2 Global shell and navigation rules

| Element | Behavior |
|---|---|
| **DEMO DATA banner** | Persistent, non-dismissible, top of every page: `DEMO DATA — Fictional simulation. Not Bangladesh Railway data or schedules.` Never hidden by CSS, route, or admin setting (N5/K4). |
| **Header / nav** | Brand label with "DEMO DATA" tag; links shown strictly by session role read from `GET /api/me` (server-side guard remains authoritative). Guest: Home, Search (if C1), Sign in, Register. Passenger: Search, My Bookings, Account/Sign out. Staff (approved only): role-appropriate links once C7 is defined. Admin: Admin dashboard links. |
| **Skip link** | First focusable element: "Skip to main content" targeting `<main id="main-content">`. |
| **Footer** | Repeated non-official disclaimer and accessibility statement link target (documented, not a legal claim; DQ11 pending). |
| **Breadcrumbs** | On detail/form pages (e.g., Search → Booking → Payment → Ticket), rendered as `<nav aria-label="Breadcrumb">`. |
| **Session expiry / unauthorized** | If a protected action returns `401`, show an inline message with a link to `/login` without losing non-sensitive form input where safe; never expose another user's data. |

**Navigation access gate (C1):** Until C1 is resolved, `/search` and its results require authentication; the nav hides Search for guests. If C1 approves guest search, `/search` becomes public while `/bookings/new` and all booking actions still require authentication (D6).

## 3. Passenger Dashboards and User Journeys

### 3.1 Home (`/`)
- Purpose: state clearly that this is a fictional DEMO DATA booking simulation; direct users to Search (or Sign in if C1 requires login) and Sign in / Register.
- Content: DEMO DATA notice, short explanation of the simulation, primary CTA to `/search`, secondary CTA to `/login` or `/register`. No train schedules, fares, or news feed (avoid presenting fictional data as official).

### 3.2 Journey search (`/search`, FR-2/J1)
- **Layout:** single-column form on mobile; two-column (form sidebar + results) on ≥1024px.
- **Form fields:** Origin station (select populated from `GET /api/stations`), Destination station (select, different from origin), Travel date (date input, constrained by `bookingWindowDays` from config), Passengers (number input, `1..maxPassengersPerBooking` from config, default 1).
- **Validation:** client-side feedback from `GET /api/config/validation`; server response `400`/`422` mapped to inline field errors and a summary alert. No invented date or gender/age rules.
- **Results (`GET /api/seats/availability`):** grouped by journey (train code/name, departure/arrival times, route), each with coach/class option cards showing `coachCode`, `seatClassName`, `availableCount`, `farePerPassenger`, and `totalFare`. Each card has a "Select" action leading to `/bookings/new` with journey parameters preserved in the URL (no sensitive passenger data in URL).
- **Empty state:** "No DEMO DATA journeys match these criteria. Try another date, station pair, or passenger count." Never fabricate results.

### 3.3 Passenger dashboard (`/bookings`, FR-6/FR-7/FR-8/J6)
- **Layout:** page header + filter/sort toolbar + booking list (table on ≥768px, stacked cards below).
- **Filters/sort:** `status`, `travelDate` range (`fromDate`/`toDate`), `page`, `pageSize`, `sort=createdAt:desc|travelDate:asc` — matching `GET /api/bookings`.
- **Booking row/card:** journey summary, travel date, seat count, total fare, PNR (only when `CONFIRMED`), primary status badge, and contextual actions:
  - `HELD`: "Complete simulated payment" → `/bookings/[id]`; hold countdown.
  - `CONFIRMED`: "View/print ticket" → `/tickets/[pnr]`; "Cancel booking" (only when cancellation is permitted by configured policy; eligibility surfaced from the server, not guessed client-side).
  - `HOLD_RELEASED`: no payment/cancellation action; "Search again" link.
  - `CANCELLED`: view separate cancellation, seat release, and refund states.
- **Pagination:** Previous/Next, current page and total count; keyboard accessible.

### 3.4 Booking and hold experience (`/bookings/new`, `/bookings/[id]`)

> **Seat selection boundary:** Inventory is keyed by `(train, travel date, coach, seat class)` with capacity counts (D2). The UI offers **coach/seat-class option selection** from search results. Individual seat-number selection, seat maps, and seat preferences are **not in MVP** (C2/DQ2) and must not be shown.

**Journey J3 — Idempotent booking, hold, successful payment:**
1. `/bookings/new` shows the selected journey summary, DEMO DATA notice, and passenger form: one row per passenger (`1..maxPassengersPerBooking`, default 4) with `name`, `age`, `gender`.
   - `gender` options and `age` bounds come **only** from `GET /api/config/validation`. If `approvalPending` is true (K1), show a clear notice that passenger validation is awaiting business approval and disable submission rather than rendering invented options or limits.
   - "Add passenger" / "Remove passenger" buttons respect configured min/max; removing the last passenger is disabled.
   - Client generates a unique `Idempotency-Key` per booking request (origin pending K3) and sends it on `POST /api/bookings`; the key is retained for safe retry of the same request (network error retry), and a new key is generated only when the user intentionally starts a new booking.
2. On `201 HELD`, navigate to `/bookings/[id]` showing:
   - Hold countdown based on `holdExpiresAt` and configured `holdDurationMinutes` (default 10).
   - Fare summary and passenger list (read-only after hold creation; no ticket modification).
   - **Simulated payment panel (FR-5):** three explicit buttons — "Simulate Success", "Simulate Failure", "Simulate Cancellation" — with a short note that no real payment or money movement occurs. `Idempotency-Key` header on `POST /api/bookings/{id}/payments` protects against double submit; buttons disable while a request is in flight.
   - On `SUCCESS`: show confirmation banner with the newly issued PNR (D3/FR-6), update status badges, and provide "View/print ticket" (`/tickets/[pnr]`).
   - On `FAILURE` / `CANCELLED` (payment cancellation, distinct from ticket cancellation per C5): show clear failure/cancellation message, note that seats were released and **no PNR was issued**, and offer "Search again".

**Journey J4 — Hold expiry, payment failure, or payment cancellation:**
- Countdown reaches zero → disable payment buttons, poll/refresh booking state, show "Your seat hold expired and the seats were released. No PNR was issued." with "Search again".
- Replaying an idempotent request after expiry returns `409 HOLD_EXPIRED`; the UI treats it as expired, never as a successful hold.

### 3.5 Ticket view and print (`/tickets/[pnr]`, FR-7/J6)
- **Layout:** accessible ticket document card with prominent DEMO DATA / non-official disclaimer, PNR, journey details (train code/name, origin/destination, travel date, departure/arrival, coach code, seat class), passengers (`name`, `age`, `gender`), total fare, issue timestamp. Field set pending C2.
- **Actions:** "Print ticket" (`window.print()` with print stylesheet that preserves the DEMO DATA notice and hides navigation/banners' interactive controls) and "Back to My Bookings".
- **Access control:** `404 NOT_FOUND` for unknown PNR or another user's PNR — render a neutral "Ticket not found" state with no indication that the PNR exists (J6). If the booking is not confirmed, render an info state rather than partial ticket data.

### 3.6 Cancellation, seat release, refunds (`/bookings/[id]`, FR-8/J5/N3)
- "Cancel booking" opens a confirmation dialog explaining that cancellation is final and cannot be undone (no ticket modification in MVP).
- Submission calls `POST /api/bookings/{bookingId}/cancellation`; repeated submissions show the existing states (idempotent), never duplicate restoration.
- **Separate status panels (N3):** three distinct labeled rows/cards — **Booking cancellation** (`cancellationStatus`), **Seat release** (`seatReleaseStatus`), **Refund** (`refundStatus`, simulated, with `refundId`). Never collapse into a single "Cancelled" badge.
- If the server reports `409 DEPARTURE_PASSED` or `409 CANCELLATION_NOT_PERMITTED`, show the respective clear message and hide/disable the cancel action. Do not compute eligibility or refund amounts in the browser (C4).

### 3.7 Staff dashboard
- **Reserved (C7):** staff accounts are inactive until `staff_approvals.status = APPROVED`; unapproved accounts see a neutral "Account pending approval" message after sign-in (or are denied sign-in per `API_SPECIFICATION.md §3`). No staff pages are specified until C7 defines assigned-schedule and booking-assistance scope; do not invent them.

## 4. Admin Dashboards and User Journeys

### 4.1 Admin navigation (`/admin`)
- Shared admin shell with sidebar navigation on ≥1024px (collapsible menu on smaller screens), persistent DEMO DATA banner, and audit awareness notice ("Administrative actions are recorded in the audit log").
- Sections: Overview (links to sections and DEMO DATA status only — no charts or analytics), Users & Approvals, Railway Data, Inventory, Bookings, Settings, Audit Logs.

### 4.2 Admin overview and governance
- **J7 — Admin/Staff governance:** admin views show which data is DEMO DATA (non-removable badge). Forms never expose a control to disable DEMO DATA mode or clear the disclaimer (`409 DEMO_LABEL_IMMUTABLE`).
- **Users & Approvals (`/admin/users`):** filter by `role`, `staffApprovalStatus`, `q`; table with pagination; role change (`PATCH /api/admin/users/{id}/role`) and staff approval/reject (`POST /api/admin/users/{id}/staff-approval`) with confirmation dialog for role changes and immediate effect messaging (no session cache).

### 4.3 Admin railway data and inventory
- **Railway Data (`/admin/railway-data`):** tabbed or sectioned management for Stations, Trains, Routes & ordered stops, Schedules, Seat classes, Coaches, Fares. Create and edit forms only (no delete buttons — destructive actions are not exposed per AGENTS.md). All list views show `isDemo: true`.
- **Inventory (`/admin/inventory`):** filter by `trainId`, `travelDate`, `coachId`, `seatClassId`; table showing `capacity`, `heldCount`, `confirmedCount`, `availableCount`, `version`. Capacity edit form sends `version` for optimistic concurrency; conflicts (`409 INVENTORY_CONSTRAINT_VIOLATION`) show a "Data changed — reload and retry" message (C6 guardrails).
- **Schedule/route/stop edits:** show a guardrail warning that active holds and confirmed bookings cannot be silently invalidated (`409` conflicts are displayed inline; DQ4/C6).

### 4.4 Admin bookings, settings, audit logs
- **Bookings (`/admin/bookings`):** read-only, filterable by `status`, `travelDate`, `pnr`, `userId`; row links to booking detail within C8 scope. No booking override form until C8 is approved.
- **Settings (`/admin/settings`):** form for the configurable settings catalogue (`SYSTEM_SETTINGS`): max passengers, booking window, hold duration, validation rules, cancellation policy, retention. Fields that are pending business approval (K1 gender values/age bounds, C4 cutoff/refund formula, K5 retention, K11 bounds, K11 timezone) are shown as read-only with an "Approval pending" badge — no invented default values. `DEMO_MODE` is displayed as locked.
- **Audit Logs (`/admin/audit-logs`):** read-only table with filters (`actorUserId`, `action`, `entityType`, `entityId`, `from`, `to`), pagination, and sanitized metadata display; no edit/delete controls (append-only, K5 retention pending).

## 5. Reusable UI Components

| Component | Purpose / key props | Accessibility contract |
|---|---|---|
| `DemoDataBanner` | Non-dismissible notice on every page and printed ticket | `role="note"`, high-contrast, never hidden via `display:none` |
| `AppShell` | Header/nav, skip link, `<main id="main-content">`, footer disclaimer | Landmarks `banner`, `navigation`, `main`, `contentinfo`; current nav item `aria-current="page"` |
| `Field` | Label, hint, required marker, inline error, control slot | `<label for>`, `aria-describedby` for hint + error, `aria-invalid` on error |
| `SelectField` / `DateField` / `NumberField` | Search and passenger inputs | Native controls with labels; min/max from server config; no placeholder-only labels |
| `Button` | Primary/secondary/danger variants, `loading` and `disabled` states | Native `<button>`, visible focus ring, `aria-busy` while loading, accessible name when icon-only |
| `JourneyCard` | Grouped search result with train, times, and option list | `<article>` with heading; semantic `<dl>` for label/value pairs |
| `CoachOptionCard` | Coach/class, availability, fare, "Select" action | Clear accessible button name including coach and class; fare and availability not color-only |
| `PassengerFormRow` | Name, age, gender inputs for one passenger | Fieldset/legend "Passenger N"; gender options exclusively from config; disabled with notice when K1 pending |
| `HoldCountdown` | Displays remaining hold time from `holdExpiresAt` | `role="timer"`; avoid per-second `aria-live` spam — announce only at configured thresholds (e.g., 2 min, 1 min) via polite live region; plain text alternative |
| `StatusBadge` | Booking, hold, payment, cancellation, seat release, refund states | Text label always present (color not sole indicator); distinct component instances for the three N3 cancellation states |
| `PaymentOutcomePanel` | Three simulated payment outcome buttons + disclaimer | Fieldset/legend; each button has explicit outcome name; disables during in-flight request |
| `BookingSummaryCard` / `TicketDocument` | Reusable booking/ticket presentation | Semantic headings and `<dl>`; DEMO DATA disclaimer embedded in both screen and print |
| `CancellationStatusPanel` | Three separate state rows + refund reference | `<dl>` with explicit labels for cancellation, seat release, refund |
| `DataTable` | Admin and booking lists with sort, filter, pagination | `<table>` with `<caption>`, `<th scope="col">`, sortable headers with `aria-sort`, pagination status in live region |
| `FilterBar` | Query filter controls + reset | `<form role="search">` where appropriate; labels on every control |
| `ConfirmDialog` | Cancellation and admin role-change confirmation | `role="dialog" aria-modal="true"`, focus trap, Escape to close, focus restored to trigger |
| `Alert` | Inline success/error/warning/info messages | `role="alert"` for errors, `role="status"` for success/info |
| `EmptyState`, `LoadingSkeleton`, `ErrorState`, `Pagination` | Shared state patterns (§7) | Meaningful text, not spinner-only; `aria-busy` on loading regions; pagination links with `aria-label` |

## 6. Design Tokens and Typography

Tokens are proposed as CSS custom properties with no external font or UI library dependency (`AGENTS.md`: minimal dependencies). Contrast ratios must be verified against WCAG 2.1 AA (≥4.5:1 normal text, ≥3:1 large text and UI component boundaries/focus indicators) during implementation.

| Category | Token | Proposed value | Usage |
|---|---|---|---|
| Color | `--color-primary` | `#0B4F6C` | Primary buttons, links, focus accents |
| Color | `--color-primary-hover` | `#083A50` | Hover/active primary |
| Color | `--color-bg` | `#F5F7F8` | Page background |
| Color | `--color-surface` | `#FFFFFF` | Cards, tables, forms |
| Color | `--color-text` | `#1B2430` | Body text |
| Color | `--color-text-muted` | `#4A5561` | Hints, metadata |
| Color | `--color-border` | `#C7D0D6` | Input/table borders (verify ≥3:1 for UI boundaries) |
| Color | `--color-error` | `#B42318` | Errors and failed states |
| Color | `--color-success` | `#146C43` | Confirmed/succeeded states |
| Color | `--color-warning` | `#9A5B00` | Hold expiry warnings, approval pending |
| Color | `--color-focus` | `#005FCC` | Focus outline (≥3:1 against adjacent colors) |
| Spacing | `--space-1` … `--space-8` | `4, 8, 12, 16, 24, 32, 48, 64` px | Margins, padding, gaps |
| Radius | `--radius-sm`, `--radius-md` | `4px`, `8px` | Inputs, buttons, cards |
| Border | `--border-width` | `1px` | Inputs, cards, table rows |
| Focus | `--focus-ring` | `3px solid var(--color-focus); outline-offset: 2px` | All interactive elements |
| Elevation | `--shadow-card` | `0 1px 3px rgba(0,0,0,0.12)` | Cards; never the only state indicator |

**Typography:** system font stack (`system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`), no remote font loading. Base `16px` (`1rem`), line-height `1.5`; headings `1.5rem` (h1), `1.25rem` (h2), `1.125rem` (h3) with `1.3` line-height; small/metadata `0.875rem` (never below `0.875rem` for essential text); tabular numerals (`font-variant-numeric: tabular-nums`) for fares, countdown, PNR, and table numbers. Use semantic heading hierarchy (one `h1` per page, no skipped levels).

## 7. Responsive Behavior

Mobile-first, four breakpoints: `<640px` (phone), `≥640px` (large phone/small tablet), `≥768px` (tablet), `≥1024px` (desktop), `≥1280px` (wide container max-width `1200px`).

| Area | Mobile (<768px) | Tablet/Desktop (≥768px / ≥1024px) |
|---|---|---|
| Header/nav | Collapsible menu button with accessible label and Escape handling | Horizontal navigation links |
| Search | Single-column form above results | Sidebar form + two-column results at ≥1024px |
| Coach options | Full-width stacked cards | Multi-column card grid |
| Passenger form | One passenger card per row, stacked | Compact rows with aligned columns |
| Booking/admin tables | Convert to stacked cards with labeled `<dl>` fields (no horizontal scrolling required) | Full `<table>` with sticky header |
| Hold countdown | Sticky bar below header while on `/bookings/[id]` | Inline in booking summary panel |
| Admin navigation | Collapsible menu | Persistent sidebar at ≥1024px |
| Ticket | Single-column document, full-width print layout | Centered document card |

- Layout must reflow at 320 CSS px width and 200% text zoom without horizontal scrolling or loss of content (WCAG 1.4.10 Reflow, 1.4.4 Resize Text).
- Touch targets: minimum `44×44` CSS px recommended for primary actions (usability guideline, not a WCAG 2.1 AA requirement).
- `@media (prefers-reduced-motion: reduce)` disables decorative transitions/animations.
- `@media print` shows only `TicketDocument` with the DEMO DATA disclaimer and hides navigation, payment controls, and cancel action.

## 8. Loading, Empty, Error and Success States

| State | Presentation | Example copy / behavior |
|---|---|---|
| **Loading** | Skeleton placeholders matching final layout (`aria-busy="true"`), button spinner with `aria-busy` | Search results skeleton; booking list skeleton; disabled submit buttons during in-flight requests (prevents duplicate submissions) |
| **Empty — search** | `EmptyState` with action | "No DEMO DATA journeys match these criteria. Try another date, station pair, or passenger count." + "Edit search" |
| **Empty — bookings / lists / audit logs** | `EmptyState` with context action | "You have no bookings yet." + "Search journeys"; admin: "No records match the current filters." + "Reset filters" |
| **Error — validation** | Field-level messages + summary `Alert` (`role="alert"`), linked by `aria-describedby` | Errors mirror `VALIDATION_ERROR.details` from the API; no invented age/gender messages before K1 |
| **Error — business/rate/state** | Inline `Alert` with safe API `error.message` | `INSUFFICIENT_AVAILABILITY`: "Seats are no longer available. Please choose another option."; `HOLD_EXPIRED`: "Your seat hold expired and the seats were released."; `RATE_LIMITED`: "Too many requests. Please wait and try again."; `409 CANCELLATION_NOT_PERMITTED` / `DEPARTURE_PASSED`: show server message; `DEMO_LABEL_IMMUTABLE`: "DEMO DATA labeling cannot be removed." |
| **Error — not found / forbidden** | Neutral `ErrorState` without enumeration | `404` on unknown or another user's PNR/booking: "Ticket not found" / "Booking not found"; `403 STAFF_APPROVAL_REQUIRED`: "Staff access requires administrator approval." |
| **Error — unexpected (`500`)** | Generic `ErrorState` + `requestId` for support reference | "Something went wrong. Please try again." Never show stack traces, SQL, tokens, or internal paths (N4) |
| **Success — hold created** | `Alert` + countdown + payment panel | "Seats held for [configured duration]. Complete simulated payment before the hold expires." |
| **Success — payment** | Banner + PNR + next action | Success: "Booking confirmed. PNR: [value]." + "View/print ticket"; Failure/Cancelled: "Payment [failed/cancelled]. Seats were released and no PNR was issued." |
| **Success — cancellation** | Three separate state panels | Booking cancellation, seat release, and simulated refund states shown independently (N3) |
| **Success — admin action** | Inline `Alert` (`role="status"`) | "Staff approval updated." / "Settings saved." / "Capacity updated." |

## 9. Accessibility Requirements (WCAG 2.1 AA, FR-12/N4/D7)

- **Target:** WCAG 2.1 Level AA. Verification: automated checks (e.g., axe via Playwright) **plus** manual keyboard-only and screen-reader testing; results recorded (N4).
- **Semantics & landmarks:** one `<h1>` per page, logical heading order, `<main>`, `<nav>`, `<header>`, `<footer>`, `<form>` with accessible names, `<table>` for tabular data, `<dl>` for label/value pairs, `<button>` for actions and `<a>` for navigation.
- **Keyboard:** all controls reachable in logical tab order and operable with Tab, Shift+Tab, Enter, Space, and Escape (dialogs); visible focus indicator on every focusable element; no keyboard traps; skip link functional.
- **Forms:** persistent visible labels (no placeholder-only labels), required-field indication, `aria-invalid` and `aria-describedby` for errors/hints, error summary that moves focus on submit failure, no reliance on color alone.
- **Dynamic updates:** `role="alert"` for errors, `role="status"` for success, polite live region for countdown thresholds and pagination status; avoid announcing every countdown second. Dialogs trap focus while open and restore focus on close.
- **Perceivability:** text contrast ≥4.5:1 (≥3:1 for large text), non-text contrast ≥3:1, 200% zoom and 320px reflow without loss, `prefers-reduced-motion` support, text alternatives for any non-text status icon.
- **DEMO DATA accessibility:** banner and ticket disclaimer are real text in the DOM and included in print output, not images or `aria-hidden` decorations.
- **Print:** logical reading order, visible DEMO DATA disclaimer, no clipped content, links/buttons hidden.

## 10. Unresolved Decisions Affecting UI

| ID | UI impact |
|---|---|
| K1, N2 | Gender options, age bounds, and whether booking submission is gated until approved; `PassengerFormRow` must render config-driven values only |
| C1 | Whether `/search` is public or login-required |
| C2, DQ2 | Coach/class-only selection vs. seat numbers; printable ticket fields |
| C3, K3, DQ7 | Pre-confirmation reference display, idempotency key origin/retry UX, PNR format/length constraints |
| C4, K2, C5, DQ9 | Cancellation eligibility display, 200 vs. 202 deferred release messaging, payment-cancellation vs. ticket-cancellation labels, separate state wording |
| C6, DQ4 | Admin edit warning text and conflict handling for schedules/routes/inventory |
| C7 | Staff dashboard pages and navigation (currently reserved) |
| C8 | Admin booking override UI (currently not exposed) |
| C9 | Password reset flow messaging and token lifetime feedback |
| K4, K5, K11, DQ11 | Final DEMO DATA seed content, configurable bounds, legal disclaimer wording, retention wording |
