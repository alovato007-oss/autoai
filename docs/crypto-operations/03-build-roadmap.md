# 03 — Implementation roadmap

A phase is not complete because code exists; it must pass tests and be verified in the target environment.

## Phase 0 — Foundation and inventory
**Status: Core repository discovery and initial read-only UI merged; deployment linkage remains unresolved**
- [x] Identify AutoAI repository and stack.
- [x] Identify existing Supabase and JARVIS foundation.
- [x] Confirm Binance public/read-only market-data boundary.
- [x] Inspect dashboard authentication and existing Node test conventions.
- [ ] Complete migration/schema/RLS inventory before data changes.
- [ ] Confirm owner identity and data boundary without exposing private data.
- [ ] Link the repository to the intended Vercel project and verify a deployment.
**Gate:** no duplicate mission, approval, or audit infrastructure; authenticated application is reachable in the intended environment.

## Phase 1 — Data foundation
Design additive crypto tables for assets, providers, market observations, opportunities, evidence, wallets, snapshots, ledger entries, alerts, and integration status. Define RLS, idempotency, indexes, retention, and rollback.
**Gate:** migration applies in a non-production environment; RLS and duplicate-ingestion tests pass.

## Phase 2 — Market intelligence
**Status: Initial adapter and authenticated market page merged to main; GitHub Actions CI passed; Vercel runtime verification pending**
Implement a provider interface and Binance public market adapter for BTC, ETH, SOL, XRP, and USDC. Store price, quote currency, source, observation time, and retrieval time. Add stale-feed handling.
**Gate:** live sourced observations visible; missing or stale data flagged.

## Phase 3 — Opportunity discovery
Build an approved-source registry. Capture terms, eligibility, work required, payout asset, minimum payout, fees, withdrawal constraints, expiry, and evidence. Require owner review before participation.
**Gate:** no opportunity can be marked paid without receipt or transaction evidence.

## Phase 4 — Earnings ledger and portfolio
Separate earned, purchased, deposit, withdrawal, internal transfer, fee, and adjustment events. Prevent self-transfers from counting as income. Distinguish confirmed, estimated, and manually entered balances.
**Gate:** reconciliation, idempotency, and calculation tests pass.

## Phase 5 — Dashboard and reports
Build overview, watchlist, opportunity inbox, earnings ledger, portfolio, alerts, and integration health. Display Not connected rather than fabricated balances.
**Gate:** authenticated owner can use the read-only dashboard on desktop and mobile.

## Phase 6 — JARVIS automation
Register missions for market refresh, opportunity refresh, evidence review queue, daily summary, and stale-feed checks. Reuse existing JARVIS missions, executions, approvals, and verifications. Add bounded retries and audit events.
**Gate:** scheduled runs execute, verify, and surface failures.

## Phase 7 — Production hardening
Complete threat model, RLS review, secrets review, dependency scan, tests, provider terms review, backups, and rollback plan.
**Gate:** critical checks pass; owner explicitly approves any future financial-action capability.

## Phase 8 — Optional future integrations
Read-only wallet monitoring or narrowly scoped exchange balance reads only after separate review. Transaction preparation, staking, and yield products are excluded from the initial release.
