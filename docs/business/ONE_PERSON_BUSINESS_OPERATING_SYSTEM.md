# One-Person Business Operating System

**Purpose:** Turn AutoAI into the operating platform for a lean, owner-operated business with recurring B2B revenue first, then reusable digital assets and software.

## Executive decision

Do not launch several unrelated businesses at once. Start with one productized service, prove customers will pay, standardize delivery, and only then convert repeated work into digital products or software.

**Initial offer:** After-hours lead capture and appointment coordination for home-service companies, beginning with roofing contractors. The system should capture missed opportunities, collect structured caller details, route urgent requests, and request/confirm appointments. It must not make unsupported promises, quote binding prices, or send customer communications without the configured consent and approval controls.

**Commercial target:** Three customers at an illustrative $1,500/month each = $4,500 monthly recurring revenue (MRR), excluding implementation fees, costs, refunds, taxes, and churn. This is a target, not a forecast.

## Business divisions

| Division | Job | Activation gate |
|---|---|---|
| Cash-flow service | Sell and deliver one recurring B2B service | One paid pilot accepted by a real customer |
| Digital assets | Sell templates, workflows, checklists, and calculators derived from proven delivery | At least three repeated customer use cases |
| Software | Turn a repeated workflow into a subscription product | Evidence of repeat demand and willingness to pay |
| Asset and investment portfolio | Retain reserves and invest surplus capital under a separate owner decision | Positive operating cash flow and reserve policy |

Only the first division is active during launch. The other divisions remain planned, not revenue-producing.

## Initial customer and offer

**Ideal customer:** A small roofing or home-service business that receives calls outside business hours and loses revenue when inquiries are missed or follow-up is delayed.

**Pilot scope:**
- Capture caller name, phone, service address, job type, urgency, and preferred callback window.
- Send the inquiry to the approved business inbox or CRM.
- Offer appointment times only from the connected calendar's live availability.
- Escalate emergencies using the customer's written escalation rules.
- Record a transcript/summary and delivery outcome where consent and applicable law permit.
- Produce a weekly report: calls handled, qualified inquiries, appointments requested/booked, unresolved items, and failures.

**Explicit exclusions:** No autonomous price quotes, contracts, payment collection, emergency dispatch, guarantees, or outbound marketing without explicit customer authorization and required consumer consent.

## Offer and pricing tests

Use one simple offer. Validate pricing in sales conversations; do not represent these numbers as market averages.

| Component | Test price | Notes |
|---|---:|---|
| Setup and configuration | $1,500 one-time | Includes workflow mapping, approved scripts, calendar/CRM connection, and acceptance testing |
| Monthly managed service | $1,500/month | Includes monitoring, reporting, maintenance, and a defined usage allowance |
| Additional usage | Quoted only after measured costs | Never promise unlimited usage before provider costs are known |

The existing AutoAI Stripe catalog/payment link must be inspected and reconciled against the approved offer before any customer is charged. No price, subscription, or payment setting should be changed without owner approval.

## Customer acquisition

Prioritize low-cost, permission-aware channels:
1. Warm referrals and existing business relationships.
2. Useful demonstration page and local search presence.
3. Industry partners and trade groups.
4. Carefully targeted, individually reviewed business outreach only after the owner approves the campaign and the applicable communications rules are checked.

No bulk unsolicited email, automated cold calls, purchased personal data, or unapproved messages. Track each prospect from source to outcome.

## Delivery workflow

1. Prospect identified and source recorded.
2. Fit checked against the service's supported use cases.
3. Discovery completed and customer requirements documented.
4. Proposal and scope approved by owner.
5. Contract and payment completed through the approved billing flow.
6. Customer consent, data handling, escalation, and retention settings recorded.
7. Workflow configured in a test environment.
8. Acceptance tests passed using customer-approved scenarios.
9. Customer explicitly authorizes go-live.
10. Monitoring and weekly reporting begin.
11. Monthly service review and renewal decision.

## Owner operating cadence

| Frequency | Owner task | System support |
|---|---|---|
| Daily | Review urgent exceptions, approvals, failed workflows, and new qualified prospects | Consolidated owner dashboard |
| Weekly | Review pipeline, demos, service quality, customer outcomes, and costs | KPI report and exception queue |
| Monthly | Reconcile collected revenue, recurring revenue, churn, provider costs, tax reserve, and cash runway | Finance summary |
| Quarterly | Decide whether to improve, pause, or expand each business division | Evidence-backed portfolio review |

## Core KPIs

- Qualified prospects by source
- Discovery calls held
- Proposals sent and accepted
- Paid pilots and active customers
- Monthly recurring revenue (MRR) based on active paid subscriptions
- Cash collected, separately from invoiced revenue
- Gross margin after telephony, model, messaging, hosting, and payment fees
- Customer retention and cancellations
- Calls handled, qualified leads, appointments, and failure rate
- Owner hours per customer

Never report pipeline, proposals, invoices, test payments, or projected revenue as collected revenue.

## 90-day execution gates

### Gate 0 — Access and readiness
- Confirm GitHub CI is green on the release candidate.
- Resolve Vercel project/team authorization and create or link the correct project.
- Confirm production and staging Supabase projects are correctly separated.
- Complete the production RLS/security review before any production schema or workflow changes.
- Confirm provider keys and billing ownership; keep secrets server-side.

### Gate 1 — Product proof
- Finish the roofing receptionist integration in isolated staging.
- Supply and validate the required voice provider key and calendar event/API configuration.
- Prove live inbound call, transcript, lead persistence, calendar availability, booking, failure recovery, and opt-out/consent handling.
- Do not use real customer data until security and retention controls are reviewed.

### Gate 2 — Paid pilot
- Complete a customer-approved scope, agreement, consent language, and acceptance checklist.
- Collect payment only after owner approval and customer agreement.
- Run a limited pilot and measure actual customer outcomes and provider costs.

### Gate 3 — Repeatability
- Deliver the same service to a second and third customer with documented configuration, monitoring, support, and offboarding.
- Confirm gross margin and owner workload before adding customers.

### Gate 4 — Asset creation
- Package only proven workflows into templates or a subscription tool.
- Validate demand before building a standalone SaaS product.
- Keep investment and physical-asset purchases separate from operating cash and require a separate owner decision.

## Current verified state and blockers

This repository and its connected infrastructure are an existing foundation, not a finished operating company.

- GitHub repository: `alovato007-oss/autoai`.
- Supabase production project: `gdlhatzkipcjycsiufes` (healthy).
- Supabase staging project: `xwnyixtgybtmiekltpag` (healthy).
- Staging currently has zero leads, customers, subscriptions, payments, offers, JARVIS missions, and JARVIS opportunities.
- Staging has no deployed Edge Functions.
- Production has multiple active Edge Function generations and known security/readiness findings. Do not change production until the function contracts and RLS findings are reviewed.
- The existing readiness register marks release HOLD; Hermes live execution, signed receipt round-trip, independent verification, and roofing receptionist live credentials remain unverified.
- Vercel currently exposes no AutoAI project or deployment to the connected account. Project authorization/creation remains a deployment blocker.
- No paying customer or collected revenue is verified.

## Definition of done

The business is not considered live until all of the following are evidenced:
- Public website deployed and health endpoint verified.
- Owner sign-in and tenant-scoped dashboard verified.
- Lead capture persists to the correct tenant.
- Billing checkout and webhook are tested in Stripe test mode, then separately approved for live mode.
- Customer workflow passes end-to-end acceptance tests.
- Provider costs, customer consent, privacy, escalation, retention, and failure recovery are documented.
- At least one real customer signs off on the pilot.
- A real payment is confirmed in Stripe and reconciled to the customer record.
- Monitoring and owner exception handling are active.

## System map

```mermaid
flowchart TD
    O[Owner / One-person operator] --> J[JARVIS control plane]
    J --> L[Lead and customer pipeline]
    J --> M[Mission and approval queue]
    J --> R[Revenue and KPI ledger]
    L --> S[Productized B2B service]
    S --> T[AI lead capture and appointment workflow]
    T --> C[Customer CRM / Calendar / Communications]
    T --> E[Evidence and outcome verification]
    E --> R
    R --> D{Proven repeat demand?}
    D -->|Yes| A[Digital assets]
    D -->|Repeated workflow| P[Micro-SaaS]
    D -->|No| I[Improve offer and delivery]
    A --> F[Retained operating cash]
    P --> F
    R --> F
    F --> V[Owner-approved reserves and investments]
```

## Operating safety rules

- JARVIS may perform reversible diagnostics and reporting only when the integration is configured for that capability.
- External communications, pricing/billing changes, financial transactions, production schema changes, credential changes, and irreversible actions require owner approval.
- Never expose Supabase service-role keys, Stripe secrets, voice-provider secrets, or signing keys in browser code or repository files.
- Never mark a mission, appointment, payment, or revenue event successful without authoritative evidence.
- Keep staging and production distinct; test in staging first.
