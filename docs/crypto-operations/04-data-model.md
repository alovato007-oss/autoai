# 04 — Data model proposal

This is a logical proposal, not an applied migration. Inspect live schemas, naming conventions, owner identity, and RLS before implementation. Prefer an additive crypto schema or namespaced jarvis crypto tables; do not overload agency/customer tables.

## Core entities

| Entity | Purpose | Required provenance |
|---|---|---|
| assets | Supported assets and network metadata | reviewed source |
| providers | Market or earning source registry | canonical URL, terms URL, checked_at |
| market_observations | Timestamped prices | provider, symbol, observed_at, fetched_at |
| opportunities | Earning offers and state | provider, terms version, checked_at |
| opportunity_evidence | Evidence and review notes | evidence type, source, captured_at |
| wallets | Public address metadata or manual account label | owner, chain, address label |
| wallet_snapshots | Point-in-time balances | source, block/time, confidence |
| ledger_entries | Earnings, purchases, transfers, fees | source reference, event time, idempotency key |
| alert_events | Market, provider, security, and job alerts | rule, severity, created_at |
| integration_status | Connection and permission status | provider, scopes, last_verified_at |

## Ledger event types

- earned — reward/task/bounty payout received and evidenced.
- purchased — user-confirmed acquisition.
- deposit — inbound transfer from outside tracked perimeter.
- withdrawal — outbound transfer.
- internal_transfer_in / internal_transfer_out — paired movements excluded from income.
- fee — network or provider fee.
- adjustment — correction with mandatory reason and audit trail.

## Confidence states

verified, estimated, manual_unverified, stale, unknown.

## Integrity rules

1. Every external observation includes provider and timestamps.
2. Use unique idempotency keys for ingestion and ledger events.
3. Store asset quantities as exact decimal/numeric values, never floating point.
4. USD values are snapshots with named price source and timestamp.
5. Self-transfers are paired and excluded from earned income.
6. Unknown cost basis remains unknown.
7. RLS restricts private portfolio and ledger rows to the owner.
8. Never store seed phrases, private keys, recovery codes, or exchange passwords.

## Proposed logical table names

crypto.assets, crypto.providers, crypto.market_observations, crypto.opportunities, crypto.opportunity_evidence, crypto.wallets, crypto.wallet_snapshots, crypto.ledger_entries, crypto.alert_events, crypto.integration_status.

Final SQL names and constraints must be derived from the live schema inventory. Do not apply this proposal to production before migration, RLS, and tests are reviewed.
