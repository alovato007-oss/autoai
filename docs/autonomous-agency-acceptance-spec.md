# AutoAI Autonomous Agency — Master Acceptance Specification

**Status:** Architecture/acceptance baseline. This document does not certify that any capability is deployed or live.
**Authority:** Owner-approved business rules and the JARVIS Operating Charter.
**System of record:** Supabase operational records, with provider-confirmed evidence linked to each mission.

## Objective

AutoAI must be able to operate a controlled, auditable agency lifecycle: discover opportunities, convert approved prospects into paying clients, deliver verified services through assigned departments, account for the economics, learn from outcomes, and report to the owner.

A stage is complete only when its output is persisted, its evidence is independently checked, and its acceptance criteria pass. Agent definitions, queued rows, generated text, or caller-supplied success flags are not proof of execution.

## End-to-end lifecycle (16 stages)

| # | Stage | Accountable owner | Required output / evidence | Completion gate |
|---|---|---|---|---|
| 01 | Opportunity discovery | Marketing + Intelligence | Source-linked opportunity record, timestamp, fit hypothesis | Source exists; duplicate check passes |
| 02 | Prospect research | Intelligence | Company/contact research, source URLs, freshness, confidence | Material claims have traceable sources |
| 03 | Lead qualification | Sales/Marketing | ICP fit, need, timing, budget signal, score, rationale | Required fields present; score reproducible |
| 04 | Proposal preparation | Sales + Finance + relevant department | Scoped proposal, deliverables, assumptions, price, timeline, margin estimate | Scope and price pass policy checks |
| 05 | Owner approval | JARVIS Approval Agent / Owner | Immutable approval decision tied to exact proposal/action version | Explicit approval before any external send or commitment |
| 06 | Payment and reconciliation | Finance | Provider event, verified payment/invoice/subscription state, accounting reference | Provider-side status independently confirmed; webhook alone is not sufficient |
| 07 | Client activation | Operations | Tenant/client record, service configuration, access boundaries, onboarding checklist | Tenant isolation and service entitlements verified |
| 08 | Department assignment | JARVIS + Operations | Mission, tasks, accountable department/agent, dependencies, deadlines | Every task has owner, acceptance criteria, and permitted tools |
| 09 | Work execution | Hermes | Authenticated execution record, idempotency key, timestamps, bounded tool trace | Real remote execution; no synthetic/caller-asserted success |
| 10 | Independent verification | QA / Verifier | Signed receipt, evidence references, test results, pass/fail rationale | Verifier validates authenticity, freshness, mission binding, and expected outcome |
| 11 | Client delivery | Operations + assigned department | Versioned deliverable, delivery record, client-safe summary | Only verified outputs are eligible for delivery; external send requires approval where policy says so |
| 12 | Operational reporting | Operations + JARVIS | Mission, SLA, quality, cycle-time, failure, and delivery report | Metrics reconcile to source records and time window |
| 13 | Shared-memory update | JARVIS Memory Steward | Source-linked facts, decisions, outcomes, lessons, version and provenance | No secrets; corrections are auditable and reversible |
| 14 | Client profitability | Finance | Collected revenue, refunds, direct costs, allocated costs, gross margin and contribution | Revenue uses reconciled collections, not booked pipeline or projected MRR |
| 15 | Improvement loop | JARVIS + department leads | Evidence-backed improvement proposal, risk, expected impact, rollback | Changes to policy, permissions, pricing, or production require approval |
| 16 | Owner report and feedback | JARVIS / Chief of Operations | Executive dashboard, blockers, exceptions, approvals needed, next actions | Every KPI links to its source; owner feedback becomes a versioned decision |

## Department ownership

- **Development:** product code, APIs, integrations, reliability, technical debt.
- **Design:** client-facing design systems, assets, UX, deliverable quality.
- **Marketing:** opportunity discovery, campaigns, positioning, content distribution.
- **Social & Content:** editorial production, channel adaptation, publishing preparation.
- **Finance:** pricing analysis, billing, reconciliation, cost attribution, profitability.
- **Operations:** onboarding, client configuration, task coordination, delivery, SLA tracking.
- **Legal:** contract and compliance review, claims/terms review, risk escalation.

JARVIS plans, coordinates, routes approvals, and reports. Hermes performs only bounded, explicitly authorized execution. The verifier is independent of the worker. Department labels or agent roster entries do not establish that work occurred.

## Mission and task contract

Every mission/task must carry, directly or through immutable linked records:

- tenant/client and asset identifiers;
- objective, scope, inputs, outputs, and acceptance criteria;
- accountable department and agent identity/version;
- dependency graph, priority, deadline, and retry policy;
- permitted tools/actions and explicit deny list;
- risk classification and required approval references;
- idempotency key and correlation/mission identifiers;
- execution start/end, runtime identity, status, and attempt count;
- evidence references and verifier decision;
- final outcome, failure reason, and report reference.

Required state progression: `planned → approval_pending (when required) → ready → claimed → executing → verification_pending → verified | rejected | failed → delivered (when applicable)`. Transitions must be server-side validated, tenant-scoped, auditable, and idempotent. A worker cannot mark its own work verified.

## Mandatory safety and authority boundaries

Owner approval is required before:
- sending external emails, messages, proposals, campaigns, or public content;
- accepting terms, signing or changing contracts, or making binding commitments;
- changing prices, discounts, billing settings, refunds, or payment destinations;
- initiating financial transactions or writing accounting records;
- destructive or irreversible production/database actions;
- changing credentials, permissions, tenant ownership, or safety policy;
- production deployment or replaying stale external-action queues.

JARVIS may autonomously perform configured, reversible, low-risk diagnostics and preparation. Approval must bind to the exact action payload/version, target, amount/scope, expiry, and expected effect. Any material change invalidates the approval. Secrets must never enter prompts, logs, memory, or repository files.

## Verification and evidence requirements

A valid execution receipt must be authenticated and bound to the mission, task, tenant, idempotency key, worker identity, issued/started/completed timestamps, result digest, and evidence references. It must include replay protection and be validated server-side. The verifier must reject missing, stale, mismatched, replayed, unsigned, or worker-self-approved evidence.

The following are explicitly not proof: agent roster records; a mission/task row without a runtime receipt; a queue row; a configured integration flag; a successful HTTP response without a validated receipt; caller-provided `success=true`; or a generated deliverable without independent acceptance checks.

## KPI definitions

| KPI | Definition / source rule |
|---|---|
| Opportunities discovered | Distinct source-backed opportunities created in the reporting window |
| Qualified leads | Leads passing the versioned qualification criteria |
| Proposals prepared / approved | Count separately; approval must reference the exact proposal version |
| Lead conversion | New paying clients divided by qualified leads in the same cohort/window |
| MRR | Active recurring contract value; label separately from cash collected |
| Cash collected | Provider-confirmed settled payments net of refunds/chargebacks for the period |
| Active paying clients | Clients with verified active entitlement and non-failed payment state |
| Verified delivery success | Delivered tasks with passing independent verification / tasks due for delivery |
| Operating expenses | Actual reconciled expenses in the period, with allocation method disclosed |
| Gross margin | (Recognized service revenue − direct service costs) / recognized service revenue |
| Contribution / operating profit | Revenue less defined direct and operating costs; disclose inclusions |
| Agent reliability | Verified successful executions / eligible execution attempts, segmented by agent and task type |
| SLA attainment | Tasks delivered within committed SLA / tasks due, excluding only documented approved pauses |

Every dashboard metric must show its reporting period, denominator, data freshness, source, and unavailable/partial status. Never substitute estimates for actuals without explicitly labeling them.

## Acceptance test suite

1. Discover a synthetic opportunity and retain its source and deduplication evidence.
2. Research and qualify a synthetic prospect with reproducible scoring.
3. Generate a proposal whose scope, price, and margin inputs are traceable.
4. Prove an external send is blocked until approval of the exact proposal version.
5. Prove changed proposal content invalidates prior approval.
6. Verify a real provider-side test payment and reconcile it without treating a webhook receipt alone as settlement.
7. Activate a test tenant and prove cross-tenant reads/writes are denied.
8. Assign tasks with accountable owners, dependencies, tool allowlists, and acceptance criteria.
9. Execute a synthetic read-only task on a real authenticated remote Hermes runtime.
10. Reject forged, unsigned, stale, replayed, cross-tenant, and mission-mismatched receipts.
11. Verify the result independently and prove the worker cannot self-verify.
12. Deliver only the verified artifact and record the delivery evidence.
13. Generate a report whose counts and totals reconcile to source records.
14. Update shared memory with provenance, versioning, and correction history; prove secrets are excluded.
15. Calculate client-level profitability from actual reconciled revenue and costs.
16. Produce an owner report with KPI lineage, blockers, and approval requests.

## Release gates and current known blockers

Production autonomous execution remains **disabled** until all of the following are evidenced:
- authenticated remote Hermes gateway (not a local CLI endpoint);
- server-side task claim/lease, bounded allowlist, timeout, and idempotency;
- authenticated, nonce/replay-protected, mission-bound execution receipts;
- independent verifier and negative security tests;
- tenant-isolation tests and reviewed RLS/grant policies;
- migration provenance reconciled between production, staging, and Git;
- provider-backed payment reconciliation and accounting integration tests;
- staging end-to-end test of the synthetic read-only mission;
- monitored deployment, rollback plan, and owner approval.

Known work items to reconcile before enabling live execution: Hermes signed receipt protocol (#32), worker runtime correction (#35), stale queue reconciliation (#31), migration history mismatch (#33), Vercel project linkage (#30), asset tenant policy (#29), and Supabase security findings (#27). These references must be rechecked before work is scheduled; issue numbers do not establish current status.

## Delivery rule

A stage is **not started**, **in progress**, **blocked**, or **accepted**. Only accepted stages count as complete. Acceptance requires a linked implementation, passing tests, runtime evidence where applicable, verifier result, and owner-visible report. Never mark the entire agency operational based solely on this document.
