# Business Operating Workspace

AutoAI is the primary asset. This folder contains the commercial operating model and launch controls.

## Source of truth

- [One-Person Business Operating System](./ONE_PERSON_BUSINESS_OPERATING_SYSTEM.md) — offer, target customer, pricing tests, delivery workflow, KPIs, 90-day gates, safety rules, and Mermaid system map.
- [Production Readiness Register](../architecture/PRODUCTION_READINESS_REGISTER_2026-11-28.md) — engineering release gates. This register takes precedence over any commercial launch target.

## Department map

| Department | Responsibility | Launch status |
|---|---|---|
| Owner / Executive | Strategy, approvals, capital allocation | Active owner function |
| Sales / Lead Desk | Prospect intake, qualification, proposals, pipeline | Existing code and schema; no verified live pipeline data |
| Service Operations | Configure and support the customer workflow | Prototype only; live provider integration not verified |
| Finance | Billing, cash collection, costs, MRR reconciliation | Existing schema/catalog; live end-to-end reconciliation not verified |
| Engineering | Application, database, integrations, CI/CD | Existing repository; release blocked |
| Risk / Compliance | Consent, privacy, RLS, approvals, evidence | Required launch gate |
| Product / Assets | Templates and software from validated workflows | Planned; not activated |

## Work sequence

1. Clear the engineering and deployment blockers.
2. Prove the first service in staging.
3. Complete customer onboarding, consent, billing test, and acceptance flow.
4. Acquire and serve one paid pilot.
5. Verify collected revenue and gross margin.
6. Repeat with customer two and three.
7. Only then activate digital products or SaaS work.

## Current release posture

**HOLD.** Do not interpret the business plan or staging configuration as a production launch. No production schema, billing, customer communications, or external workflow activation is authorized by this workspace.
