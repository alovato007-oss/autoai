# Personal Crypto Operations — AutoAI / JARVIS

**Status:** Blueprint and first read-only market-watch implementation merged to `main`; GitHub Actions CI passed; Vercel deployment is not yet linked/verified.
**Scope:** Private personal use only
**Starting-cost target:** $0
**Primary objective:** Discover legitimate earning opportunities, monitor selected crypto assets, track verified receipts, and protect holdings.

## Non-negotiable scope

This is not a customer-facing product, mining service, or revenue agency offer. Initial capabilities are read-only for markets and wallets. No trading, transfers, swaps, lending, staking, transaction signing, or spending funds without a separate explicit approval flow.

## Verified foundation

- Repository: https://github.com/alovato007-oss/autoai
- Application: Next.js 16 / React 19
- Database: existing Supabase project with JARVIS operational infrastructure
- Existing JARVIS model includes missions, executions, agents, memories, opportunities, approvals, and verifications
- Binance connector: public market data; not authenticated exchange account or wallet access
- PR #40 merged to `main`; associated GitHub Actions CI run completed successfully
- Vercel deployment checks failed due to build-rate-limit responses; Vercel's linked-project discovery currently does not find this repository, so production runtime is not verified

These facts describe the inspected foundation. They do not mean the crypto department is already deployed.

## Single source of truth

- **GitHub:** source code, architecture, diagrams, policies, migrations, tests, and runbooks.
- **Supabase:** runtime market observations, opportunities, evidence, earnings ledger, wallet snapshots, approvals, and audit events.
- **AutoAI dashboard:** owner control surface.
- **JARVIS:** orchestration, task routing, verification, and reporting.
- **External providers:** market feeds and earning sources with explicit connection status.

## Start here

1. Vision and scope — 00-vision-and-scope.md
2. Categorized folder map — 02-folder-map.md
3. Categorized folder map — diagrams/00-categorized-folder-map.mmd
4. System architecture — diagrams/01-system-architecture.mmd
5. Data flow — diagrams/02-data-flow.mmd
6. Build roadmap — 03-build-roadmap.md
7. Data model — 04-data-model.md
8. Security and approvals — 05-security-and-approvals.md
9. Opportunity policy — 06-opportunity-policy.md
10. Dashboard specification — 07-dashboard-spec.md
11. Operations runbook — 08-operations-runbook.md

## Definition of done

The system is operational only when market data is timestamped and sourced; opportunities contain verified terms and evidence; earnings are recorded only after a verifiable receipt; balances distinguish confirmed from estimated/manual values; sensitive actions are blocked unless separately approved; tests cover validation, permissions, idempotency, and failures; and monitoring reports stale feeds and failed jobs honestly.

## Current status

- [x] Repository and application stack identified
- [x] Existing JARVIS / Supabase foundation identified
- [x] Binance capability boundary documented
- [x] Personal-use scope and $0 starting-cost target defined
- [x] Dashboard auth and existing Node test conventions inspected
- [x] Read-only Binance market adapter and authenticated market page merged to main
- [x] GitHub Actions CI run for the merged change completed successfully
- [ ] Vercel Git project linkage and deployment/runtime verification
- [ ] Full application build/type-check/lint verification in target environment
- [ ] Crypto schema and RLS migration reviewed and applied
- [ ] Opportunity discovery and verification implemented
- [ ] Earnings ledger and portfolio read model implemented
- [ ] Dashboard connected to persistent market and portfolio records
- [ ] Scheduled monitoring and alerts verified
- [ ] End-to-end and production-readiness tests completed
