# OPEN_QUESTIONS.md — Unresolved Decisions Register

## 1. Purpose
Single register of unresolved product, business-policy, technical, and legal decisions blocking full implementation-ready specification. No answers are guessed. Statuses: **Open** / **Partially resolved**.

## 2. Approval Gates
| Gate | Must be resolved before | Blocking IDs |
|---|---|---|
| Booking validation | Building booking submission/validation | K1, K3, C2, C3, DQ1, DQ2 |
| DEMO DATA & search | Finalizing seed data and search | K4, C1, DQ1, DQ11 |
| Payment & confirmation | Payment/confirmation flow | C3, DQ5, DQ7 |
| Cancellation, release, refund | Cancellation/refund flow | K2, C4, C5, DQ9 |
| Governance & security | RBAC/staff/admin workflows, privacy | K5, C6, C7, C8, C9, DQ11 |
| Disruptions | Train cancellation/schedule-change handling | DQ3, DQ4 |
| Architecture | Any implementation | D8 (stack), DQ10 |

## 3. Carry-Over Decisions from `PROJECT_SPECIFICATION.md`

| ID | Question | Category | Owner | Status |
|---|---|---|---|---|
| K1 | Allowed gender values, age limits, and whether booking launch is gated until approved | Business policy | Business/Product Owner | Open (blocks K1 validation) |
| K2 | How "atomic cancellation + inventory updates" works with configurable seat release timing | Technical + Business | Engineering Lead + Business | Open |
| K3 | Idempotency key origin, replay behavior (different payload, replay after expiry); broader duplicate-booking policy | Technical + Business | Engineering Lead / Business | Partially resolved (N1 idempotency rule approved) |
| K4 | Final DEMO DATA content and non-removable labeling; bounds for 4-passenger/30-day/10-minute defaults | Business policy | Project Owner | Partially resolved (labeling rule approved; content pending) |
| K5 | 12-month audit retention approval; legal retention, deletion/anonymization policy | Legal/Privacy | Legal/Privacy Reviewer + Project Owner | Open |
| C1 | Guest vs. login-required search | Business policy | Business/Product Owner | Open |
| C2 | Capacity-count vs. seat-number allocation; printable ticket content | Business + Technical | Business + Engineering | Open |
| C3 | Booking state model, pre-confirmation reference, PNR timing | Business + Technical | Business + Engineering | Open |
| C4 | Cancellation cutoff and refund calculation rules | Business policy | Business/Product Owner | Open |
| C5 | Hold-release / ticket-cancellation / refund terminology and states | Product + Technical | Product Owner + Engineering | Open |
| C6 | Admin inventory edit guardrails during active holds | Technical + Admin | Engineering Lead + Admin | Open |
| C7 | Staff booking-assistance scope and schedule assignment | Business policy | Project Owner | Open |
| C8 | Admin booking management/override bounds | Business policy | Project Owner | Open |
| C9 | Password reset delivery channel and token lifetime | Technical + Product | Engineering Lead + Product Owner | Open |
| K11 | Bounds for configurable defaults; departure/cutoff timezone | Business policy | Business/Product Owner | Partially resolved (defaults approved) |

## 4. New Domain Questions from Research

| ID | Question | Category | Owner | Evidence / why it matters |
|---|---|---|---|---|
| DQ1 | Is availability tracked per origin–destination segment (allowing resale of non-overlapping legs) or across the whole train? | Business + Technical | Business + Engineering | UIC 171/918 reservation lists (S1); affects inventory key and double-booking rules |
| DQ2 | Are individual seats/berths assigned, or capacity counts only? What must the printable ticket show? | Business + Technical | Business + Engineering | C2; UK Condition 3.3 distinguishes ticket from seat reservation (S4) |
| DQ3 | Is train cancellation / schedule-change handling in MVP? If so, what passenger remedies and states (refund, re-routing, notice)? | Business policy | Project Owner | S3 Art. 18–19; S4 Conditions 28.3, 30.1; S6 Citizen Charter — all jurisdiction-specific, none adopted |
| DQ4 | How do admin schedule edits affect existing holds and confirmed bookings? | Technical + Admin | Engineering Lead + Admin | C6; prevents silent invalidation of tickets |
| DQ5 | How are simulated payment "pending/unknown" outcomes represented and resolved without double booking or double refund? | Technical | Engineering Lead | S6 documents real-world failed-deduction reconciliation; simulated MVP needs its own rule |
| DQ6 | How is hold expiry enforced and which timezone defines departure/cutoff? | Technical + Business | Engineering Lead + Business | K11; affects cancellation eligibility and expiry |
| DQ7 | What PNR/booking-reference format and length (if any constraints)? | Business + Technical | Business + Engineering | D3 requires unique reference after confirmation; no format invented |
| DQ8 | Confirm exclusion of quotas, waitlist/RAC, overbooking, concessions, and child/age fare rules from MVP | Business policy | Project Owner | S5, S6 illustrate these as operator-specific; not in D1–D8 |
| DQ9 | Is seat release on cancellation immediate or deferred, and how is duplicate restoration prevented? | Business + Technical | Business + Engineering | K2, N3 |
| DQ10 | What boundary/interface allows future authorized railway integrations without committing to a stack now? | Technical | Architecture Lead (separate decision) | D1 |
| DQ11 | What local legal, privacy, consumer-rights, and disclaimers requirements apply to a non-official demo? | Legal | Legal/Privacy Reviewer | S2–S6 are non-Bangladesh or official-only evidence; no legal requirement invented |

## 5. Explicitly Out of Scope Unless Approved
Official Bangladesh Railway integration or policies; real payment processing; ticket modification; MFA; waitlist/RAC/quotas/overbooking; concessions and age-based fares; statutory delay compensation; production railway operation.
