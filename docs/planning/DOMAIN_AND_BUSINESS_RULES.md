# DOMAIN_AND_BUSINESS_RULES.md — Railway Reservation Domain Research

## 1. Purpose and Scope
Research-based reference for railway reservation domain concepts and their impact on the Railway Ticket Booking Platform MVP. **Not a policy approval or implementation design.** The MVP is a DEMO DATA simulation; no official railway policies, fares, or legal rules are adopted or invented. Stack and tooling remain undecided. Sources retrieved 2026-12-27.

## 2. Authoritative Source Registry

| # | Source | Category | What it establishes | Access note |
|---|---|---|---|---|
| S1 | UIC Leaflets 918-0, 918-1, 918-2, 170, 171 — [UIC shop: 918-0/918-1 message exchange](https://shop.uic.org/en/1-remote-data-transmission-and-data-processing/9432-electronic-reservation-of-seats-berths-and-electronic-production-of-travel-documents-exchange-of-messages-9465.html), [UIC 170/918-2 dependencies](https://shop.uic.org/en/17-commercial-measures-with-regard-to-facilities-to-be-provided-in-connection-with-passenger-train-services/62-52-regulations-governing-production-of-manual-reservation-vouchers.html) | General / international technical standards | Electronic seat/berth reservation, exchange of reservation messages, electronic production of travel documents, and "reservation lists" describing available places (UIC 171) | Full texts are paid/restricted via UIC; only public descriptions reviewed |
| S2 | COTIF / CIV (Uniform Rules concerning the Contract of International Carriage of Passengers by Rail) — [OTIF CIV PDF](https://otif.org/fileadmin/new/3-Reference-Text/3A-COTIF99/04_Appendix_A.pdf), [CIT COTIF page](https://www.cit-rail.org/en/rail-transport-law/cotif/) | International carriage law | Contract of carriage baseline for international rail; scope: Europe, Maghreb, Middle East — **not Bangladesh** | Official text |
| S3 | [Regulation (EU) 2021/782](https://eur-lex.europa.eu/eli/reg/2021/782/oj/eng) (in force; repealed Regulation (EC) 1371/2007) | EU passenger rights | Reimbursement/re-routing on cancellation or ≥60 min delay, 25%/50% delay compensation, assistance and information duties, exemptions | EU jurisdiction only |
| S4 | [National Rail Conditions of Travel (UK, from 30 July 2026)](https://www.nationalrail.co.uk/nrcot/) and [Conditions PDF](https://assets.nationalrail.co.uk/e8xgegruud3g/7iflSDtwN50mQZMP6SKWH0/3bded7549df32c2f5eeadefac8bcb5d9/National_Rail_Conditions_of_Travel_July_2026.pdf); [2026 refund changes](https://www.nationalrail.co.uk/help-and-assistance/compensation-and-refunds/refunds-change/) | UK operator conditions | Seat reservations (Condition 3), refund on unused tickets (29), disruption refunds (30), delay compensation (32); refund rule changes effective 1 April 2026 | GB jurisdiction only |
| S5 | [IRCTC Terms & Conditions](https://contents.irctc.co.in/en/Terms%20and%20conditions.pdf), [IRCTC Refund Rules](https://contents.irctc.co.in/en/REFUND%20RULES%20wef%2012-Nov-15.pdf), [E-Ticket Cancel](https://contents.irctc.co.in/en/eticketCancel.html), [Indian Railways Refund Rules](https://www.indianrail.gov.in/enquiry/StaticPages/StaticEnquiry.jsp?StaticPage=refund_Rules.html&locale=en) | India operator rules | E-ticket cancellation only until chart preparation; waitlist/RAC; time-based refund deductions; PNR-based reservation workflow | India jurisdiction only |
| S6 | [Bangladesh Railway e-Ticketing](https://eticket.railway.gov.bd/en), [notice 24 Dec 2026](https://railway.gov.bd/pages/notices/%E0%A6%9C%E0%A6%B0%E0%A7%81%E0%A6%B0%E0%A6%BF-%E0%A6%AC%E0%A6%BF%E0%A6%9C%E0%A7%8D%E0%A6%9E%E0%A6%AA%E0%A7%8D%E0%A6%A4%E0%A6%BF-%E0%A6%9F%E0%A7%8D%E0%A6%B0%E0%A7%87%E0%A6%A8%E0%A7%87%E0%A6%B0-%E0%A6%85%E0%A6%97%E0%A7%8D%E0%A6%B0%E0%A6%BF%E0%A6%AE-%E0%A6%9F%E0%A6%BF%E0%A6%95%E0%A7%87%E0%A6%9F-%E0%A6%B8%E0%A6%82%E0%A6%97%E0%A7%8D%E0%A6%B0%E0%A6%B9%E0%A7%87%E0%A6%B0-%E0%A6%B8%E0%A6%AE%E0%A7%9F%E0%A6%B8%E0%A7%82%E0%A6%9A%E0%A6%BF-%E0%A6%AA%E0%A6%B0%E0%A6%BF%E0%A6%AC%E0%A6%B0%E0%A7%8D%E0%A6%A4%E0%A6%A8-adw9j3-6b2cdbf1a3811bf3614dd9d1), [static e-ticketing rules](https://railway.gov.bd/pages/static-pages/691997d2933eb65569ddf747), [Rajbari Citizen Charter](https://railway.rajbari.gov.bd/bn/site/page/CayW-%E0%A6%B8%E0%A6%BF%E0%A6%9F%E0%A6%BF%E0%A6%9C%E0%A7%87%E0%A6%A8-%E0%A6%9A%E0%A6%BE%E0%A6%B0%E0%A7%8D%E0%A6%9F%E0%A6%BE%E0%A6%B0) | Bangladesh official (evidence only) | Advance sale window (10 days on e-ticket page; 7 days from 1 Jan 2027 per notice), seat type guide, extra-coach surcharge, failed-payment bank/MFS refund within 8 business days, 2-hour grievance window, Citizen Charter child concessions and full refund on train cancellation | Official sources conflict on the advance window; exact passenger-cancellation fee schedule not verified |

## 3. General Domain Concepts (Country-Independent)

### 3.1 Stations, Trains, Routes, Stops
- A **station** is a named stop with an identity; a **train** is a scheduled service; a **route** is an ordered sequence of stops with arrival/departure times; a **journey** is the origin→destination segment of a train on a specific travel date.
- **Impact on MVP:** D1 requires admin-managed stations, trains, routes, schedules. Stop order and intermediate stops should be modeled distinctly from the searched origin/destination. **Unknown:** whether inventory is per segment or per whole train (DQ1).

### 3.2 Schedules, Journey Dates, Fares
- A timetable defines recurring running days and stop times; a **journey date** is tied to the departure at the boarding station. Fares may vary by distance/segment, class, train, and concessions (S3–S6 show jurisdiction-specific variation).
- **Impact on MVP:** Seeded DEMO DATA must distinguish service definitions from dated journey instances. Display only seeded fares with DEMO DATA labeling. No real tariff, concession, or tax rules in MVP (FR-1, FR-2). **Unknown:** fare derivation rule for fictional data (business approval of seed content, K4); departure timezone (K11).

### 3.3 Coaches, Seat Classes, Inventory
- Coaches hold seats/berths grouped by class; "reservation lists" describe available places for a service (S1: UIC 171, 918-1). Inventory may be per-seat or capacity-count, and may be segmented by route leg; quotas, waitlists, and overbooking are operator-specific.
- **Impact on MVP:** Approved key is `(train, travel date, coach, seat class)` with count-based capacity (D2). No seat numbers, quotas, waitlist, RAC, or overbooking approved (C2, DQ8). Segment-level availability is unresolved (DQ1).

### 3.4 Passenger Reservations and Seat Holds
- A **reservation** is an entitlement to a seat/berth; a **ticket** is the travel document, and the two are distinct in some frameworks (S4 Condition 3.3: ticket does not automatically entitle a seat unless reserved). Online booking commonly holds inventory for a bounded time before payment confirmation; PNR/booking reference identifies the reservation.
- **Impact on MVP:** FR-4 uses a configurable 10-minute hold; FR-6 issues PNR only after successful simulated payment (D2, D3). Idempotency key (N1) is our technical duplicate-request control; broader duplicate policy pending. Pre-confirmation reference and state model remain unresolved (C3).

### 3.5 Concurrent Bookings and Double-Booking Prevention
- Shared inventory requires atomic check-and-allocate (conditional updates or locking) plus idempotent retries and deterministic expiry reclamation, so concurrent users cannot exceed capacity or be allocated the same seat (general principle; S1 defines reservation message/data exchange foundations).
- **Impact on MVP:** FR-4, FR-8, J8 (50–100 concurrent users, <500ms, zero over-allocation). Admin edits must respect active holds and confirmed counts (C6). Timing/failure semantics of "payment pending" are unresolved (DQ5).

### 3.6 Payment, Cancellation, Refunds
- Payment confirmation is distinct from reservation creation. Cancellation eligibility and refund amount typically depend on timing, ticket type, and whether disruption was passenger- or operator-caused (S3, S4, S5, S6 differ sharply). Cancellation, seat release, and refund are separate lifecycle concerns.
- **Impact on MVP:** N3 mandates separate booking cancellation, seat release, and refund states; D4 mandates simulated refunds and no cancellation after departure under a configurable policy. Do **not** copy EU/UK/India/Bangladesh fee schedules or thresholds (K4/C4).

### 3.7 Failed Payments and Expired Reservations
- Unpaid holds expire; payment failure or abandonment must release inventory. Where money may have been deducted without confirmation, operators define reconciliation/refund processes (S6: bank/MFS refund within 8 business days — Bangladesh-specific evidence only).
- **Impact on MVP:** FR-4/J4 release holds on expiry, failure, or payment cancellation. Simulated payments avoid real funds, but a distinct "pending/unknown" outcome and reconciliation rule are unresolved (DQ5).

### 3.8 Train Cancellations and Schedule Changes
- Operators may cancel or reschedule services; passenger remedies are jurisdiction- and contract-specific: EU 2021/782 Art. 18–19 (reimbursement or re-routing for ≥60 min delay/cancellation; 25%/50% compensation), UK Conditions 28.3 and 30.1 (full refund with no admin fee if cancelled, delayed, rescheduled, or reservation not honoured), Bangladesh Citizen Charter (full refund on train cancellation).
- **Impact on MVP:** **No disruption workflow is approved.** Admin schedule changes must not silently invalidate confirmed bookings (C6). Whether MVP includes a minimal train-cancellation flag and configurable passenger remedy is an open decision (DQ3).

## 4. Country-Specific Policies — Evidence Only (NOT Adopted)

| Jurisdiction | Verified evidence | Source | Why not adopted |
|---|---|---|---|
| EU | ≥60 min delay/cancellation → reimbursement or re-routing; 25%/50% delay compensation; assistance and information duties | S3 | EU law; not applicable to a fictional demo |
| UK (Great Britain) | One reservation per person per train; reservations normally until 2h before departure; ticket ≠ seat guarantee; unused-ticket refund before validity, admin fee ≤£5; full no-fee refund if cancelled/delayed/rescheduled or reservation not honoured; 2026 refund changes | S4 | GB operator conditions |
| India | E-ticket cancellation until chart preparation; waitlist/RAC; time-based refund deductions; PNR-based workflow | S5 | Indian Railways/IRCTC rules |
| Bangladesh | 10-day advance sale on e-ticket page vs. 7-day from 1 Jan 2027 official notice; named seat classes; extra-coach surcharge; failed-deduction refund within 8 business days; 2-hour grievance window; child concessions; full refund on train cancellation; clerkage charge on passenger cancellation | S6 | Official Bangladesh Railway rules; explicitly out of scope for MVP simulation; exact fee schedule unverified |

## 5. Mapping to Our MVP Requirements

| Domain concept | Our approved requirement | Gap / decision |
|---|---|---|
| Routes & stops | D1 admin-managed trains, stations, routes, schedules | Segment-level inventory vs whole-train (DQ1) |
| Schedules, dates, fares | D1 seeded DEMO DATA; D2 configurable 30-day window | Seed approval (K4), timezone (K11) |
| Coaches, classes, inventory | D2 `(train, date, coach, class)` | Seat numbers vs counts, ticket content (C2) |
| Reservations & holds | D2 10-min configurable hold; D3 PNR after payment | State model & pre-payment reference (C3), idempotency semantics (K3) |
| Concurrency | D7 50–100 concurrent, <500ms, no conflicts | Admin edit guardrails (C6), pending/unknown payment (DQ5) |
| Payment & cancellation | D3 simulated payments; D4 configurable policy; N3 separate states | Cutoff/refund formula (C4), atomic + deferred release (K2) |
| Failed payment / expiry | D3 failure/cancellation; FR-4/J4 hold release | Reconciliation of ambiguous payment outcomes (DQ5) |
| Train cancellation / reschedule | Not specified in D1–D8/N1–N5 | Scope & passenger remedy decision (DQ3) |

## 6. Deliberately Not Assumed
Segment-based inventory, individual seat numbering, quotas/waitlist/RAC/overbooking, concession or child fares, official cancellation fee percentages, statutory delay compensation, local legal obligations, PNR format, departure timezone, and payment-pending reconciliation rules. See `OPEN_QUESTIONS.md`.
