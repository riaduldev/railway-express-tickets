# ACCESSIBILITY_STANDARDS.md — UI/UX Accessibility Requirements

**Status:** Design proposal for approval. Based on `docs/ui-ux/UI_UX_SPECIFICATION.md`, `docs/planning/PROJECT_SPECIFICATION.md` (FR-12, N4), and the WCAG 2.2 AA success criteria. Note: the approved project docs currently cite **WCAG 2.1 AA**; this document sets **WCAG 2.2 AA** as the target standard (a proposed upgrade, subject to approval).

Non-negotiable: no invented features outside the approved UI scope (seat-number selection remains out of scope per C2/DQ2).

## 1. Target Standard

Target: **WCAG 2.2 Level AA**. All requirements below are WCAG 2.2 AA success criteria unless marked otherwise. Conformance will be verified with automated checks (e.g., axe) plus manual keyboard-only and screen-reader testing (N4/J9).

Applicable criteria (abbreviated by name):

- Perceivable: 1.3.1 Info and Relationships; 1.4.1 Use of Color; 1.4.3 Contrast (Minimum); 1.4.11 Non-text Contrast (Minimum); 1.4.8 Visual Presentation; 1.4.10 Reflow.
- Operable: 2.1.1 Keyboard (all); 2.1.3 Keyboard (Escapable); 2.4.3 Focus Order; 2.4.7 Focus Visible; 2.4.11 Focus Not Obscured; 2.4.13 Focus Appearance; 2.5.8 Target Size (Minimum).
- Understandable: 3.2.2 On Input; 3.3.1 Error Identification; 3.3.2 Labels or Names (Required); 3.3.3 Error Suggestion; 3.3.4 Error Prevention (Legal, Financial, Data).
- Robust: 4.1.1 Parsing (for all UIs); 4.1.2 Name, Role, Value; 4.1.3 Status Messages.

## 2. Global Requirements

### 2.1 Keyboard Navigation

| Requirement | WCAG criteria | Detail |
|---|---|---|
| All functionality operable by keyboard (Tab, Enter, Space) | 2.1.1 Keyboard (all) | Buttons, links, selects, dialogs, and custom controls (e.g., "Add passenger", "Select" on coach/class cards) must be native `<button>`/`<a>` or have explicit keyboard handlers |
| Dialogs: Escape closes; focus trap while open; focus restored on close | 2.1.3 Keyboard (Escapable) | Confirm dialogs (e.g., cancellation confirmation) trap focus and restore it to the trigger on close |
| Logical tab order (page → form → actions); no keyboard traps | 2.4.3 Focus Order | DOM order follows the visual/logical order; skip link ("Skip to main content") is first focusable element |
| Visible focus indicator on every focusable element | 2.4.7 Focus Visible | Focus ring must meet 3:1 against adjacent colors (per design-token rule) |
| Modal dialog content not obscured by background | 2.4.11 Focus Not Obscured | Dialog's title/labels within the viewport when opened |
| Custom widget focus appearance matches its normal state | 2.4.13 Focus Appearance | Focus ring consistent with the widget's design tokens |

### 2.2 Screen Readers

| Requirement | WCAG criteria | Detail |
|---|---|---|
| Information and relationships programmatically available | 1.3.1 Info and Relationships | Every form control has a `<label>`; tables use `<caption>`/`<th scope>`; lists use list semantics; ticket view uses headings and `<dl>` |
| Name, role, value for custom widgets | 4.1.2 Name, Role, Value | Buttons expose accessible name (e.g., "Simulate success"); selection cards expose state (e.g., `aria-pressed` or selected attribute) |
| Status messages announced | 4.1.3 Status Messages | Success/error/info messages use `role="status"` or `role="alert"` with `aria-live` as appropriate |
| Errors identified by text, not color alone | 3.3.1 Error Identification | Error messages are text and linked via `aria-describedby`; no color-only meaning for states (e.g., "CONFIRMED" badge text always present) |
| Hold countdown announced at thresholds only | (Usability, from UI spec) | `role="timer"`; no per-second live announcements; polite live region for threshold changes |

### 2.3 Form Labels and Validation

| Requirement | WCAG criteria | Detail |
|---|---|---|
| Every input has a visible label (no placeholder-only labels) | 3.3.2 Labels or Names (Required) | All fields in search, passenger form, admin forms have `<label for>` |
| Errors are identified and described in text | 3.3.1 Error Identification; 3.3.3 Error Suggestion | `VALIDATION_ERROR.details` mapped to field-level messages; generic summary alert |
| No invented validation rules | (Project rule) | Gender/age options and limits come only from `GET /api/config/validation`; while `approvalPending`, submission is disabled with an explanatory notice (K1) |
| Error prevention for data entry | 3.3.4 Error Prevention (Legal, Financial, Data) | Booking cannot be submitted with invalid data; client validation mirrors server validation (N2) |
| On-input feedback for immediate field corrections | 3.2.2 On Input | As the user corrects a field (e.g., removes a passenger beyond the configured max), the count updates without requiring submission |

### 2.4 Color Contrast

| Requirement | WCAG criteria | Detail |
|---|---|---|
| Text contrast ≥ 4.5:1 (normal) / ≥ 3:1 (large text) | 1.4.3 Contrast (Minimum) | Design tokens must satisfy this; verify with automated contrast checks |
| UI component boundaries, focus rings, chart/data graphics ≥ 3:1 | 1.4.11 Non-text Contrast (Minimum) | Focus ring, borders, selected option states must meet 3:1 |
| Color is never the only means of conveying state | 1.4.1 Use of Color | Status is always text (e.g., "CONFIRMED", "HELD") |

### 2.5 Mobile Responsiveness

| Requirement | WCAG criteria | Detail |
|---|---|---|
| Reflow at 320 CSS px and 200% text zoom without loss | 1.4.10 Reflow | No horizontal scrolling; tables stack to labeled cards on small screens |
| Text can be resized (200%) without truncation of essential content | 1.4.4 Resize Text | No fixed pixel widths for critical text; print stylesheet keeps content readable |

### 2.6 Browser Compatibility

| Requirement | WCAG criteria | Detail |
|---|---|---|
| Parsing correctness across browsers (semantics preserved) | 4.1.1 Parsing | Use semantic HTML; test in evergreen browsers (Chrome, Edge, Firefox, Safari) |
| Behavior parity for custom widgets (dialog, countdown, selection cards) | (Usability) | Test keyboard and SR behavior in at least Chrome and Firefox |

## 3. Accessible Seat Selection (Explicit Boundary)

Individual seat-number selection is **out of scope** (C2/DQ2). The accessible equivalent is **coach/class option selection**:

- Each coach/class option is a native `<button>` (or link) with an accessible name that includes the coach code and class name, plus the availability count and fare as text (e.g., "Coach D1 — Fictional Class — 18 available — 450.00 BDT per passenger").
- Selection state is programmatically reflected (`aria-pressed="true"` on select, or a `selected` attribute) and never conveyed by color alone.
- Insufficient availability disables the option with a text message ("No seats available") and an `aria-describedby` hint.
- The booking flow's passenger count limits (1..`maxPassengersPerBooking`) are enforced with visible text (e.g., "Maximum 4 passengers") so users know the constraint before submission.

## 4. Quick Reference (component → criteria)

| Component | WCAG 2.2 AA criteria |
|---|---|
| `Button`, `ConfirmDialog` | 2.1.1, 2.1.3, 2.4.3, 2.4.7, 2.4.11, 2.4.13, 3.3.1, 3.3.4 |
| `Field`, `SelectField`, `DateField`, `NumberField` | 1.3.1, 3.3.2, 3.3.1, 3.3.3, 4.1.2 |
| `JourneyCard`, `CoachOptionCard`, `PassengerFormRow` | 1.3.1, 4.1.2, 1.4.1, 1.4.3, 1.4.11 |
| `StatusBadge`, hold countdown, payment outcome panel | 4.1.3, 1.4.1, 2.4.7 |
| `DataTable`, `FilterBar`, pagination | 1.3.1, 4.1.2 |
| `DemoDataBanner`, ticket document | 1.4.3 (contrast), 1.4.8 (visual presentation in print) |

## 5. Verification Plan (N4)

- Automated: axe (via Playwright) on every page and state (loading, empty, error, success).
- Manual: keyboard-only walkthrough of search → booking → payment → cancellation → ticket; screen-reader check of forms, status messages, hold countdown, and ticket.
- Record results; target WCAG 2.2 AA conformance.
