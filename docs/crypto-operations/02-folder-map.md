# 02 — Categorized information and folder system

This is the canonical documentation and planning home for the personal crypto department.

## Folder taxonomy

| Category | Purpose |
|---|---|
| 00 — Vision and scope | Mission, boundaries, success metrics |
| 01 — Product and architecture | System design, integration boundaries |
| 02 — Market intelligence | Assets, feeds, price history, alerts |
| 03 — Earning opportunities | Provider registry, eligibility, payout evidence |
| 04 — Portfolio and ledger | Wallet snapshots, earnings, transfers, fees |
| 05 — Risk and security | Threat model, permissions, approvals |
| 06 — Automation and agents | JARVIS missions, schedules, retries |
| 07 — Dashboard and analytics | Views, KPIs, reports |
| 08 — Testing and operations | Test plans, runbooks, incidents |
| diagrams | Editable Mermaid source files |

## Canonical repository layout

docs/crypto-operations/
- README.md
- 00-vision-and-scope.md
- 02-folder-map.md
- 03-build-roadmap.md
- 04-data-model.md
- 05-security-and-approvals.md
- 06-opportunity-policy.md
- 07-dashboard-spec.md
- 08-operations-runbook.md
- diagrams/
  - 01-system-architecture.mmd
  - 02-data-flow.mmd
  - 03-build-sequence.mmd

## Future implementation folders

Create these only as implementation begins:
- app/(app)/crypto/ — authenticated dashboard
- app/api/crypto/ — authenticated API routes
- lib/crypto/domain/ — types, schemas, calculations
- lib/crypto/providers/ — market and opportunity adapters
- lib/crypto/services/ — portfolio, opportunity, ledger, alert services
- lib/crypto/jobs/ — scheduled ingestion and verification
- supabase/migrations/ — reviewed schema changes
- tests/crypto/ — unit and integration tests

## Documentation rules

One canonical copy of each policy. Link to existing AutoAI/JARVIS architecture instead of duplicating it. Mark capabilities Planned, In Progress, Verified, Blocked, or Retired. Record dates and evidence for verification. Mermaid diagrams stay as source-controlled .mmd files.
