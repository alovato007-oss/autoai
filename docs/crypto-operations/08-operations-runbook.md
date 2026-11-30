# 08 — Operations runbook

## Daily automated checks (target behavior)

1. Refresh public market watchlist.
2. Validate provider response schema and timestamp.
3. Mark stale feeds and create alert.
4. Refresh listings only from approved opportunity sources.
5. Re-check terms and expiry for active opportunities.
6. Reconcile new payout evidence; never infer payment.
7. Generate concise owner summary.
8. Record job result, duration, source, and sanitized error.

## Daily report

Market snapshot for BTC, ETH, SOL, XRP, USDC; verified crypto earned today/week/month; pending payouts; new opportunities for review; rejected opportunities and reasons; ledger discrepancies; integration health; stale data; and approvals awaiting owner.

## Failure handling

| Failure | Expected behavior |
|---|---|
| Market provider timeout | Keep last observation, mark stale, alert |
| Invalid payload | Reject payload, log schema error, alert |
| Duplicate observation | Idempotently ignore |
| Opportunity terms unavailable | Mark needs review |
| Payout evidence missing | Keep payout pending |
| Wallet provider disconnected | Show not connected/stale, never zero balance |
| JARVIS job failure | Bounded retry, record and alert |
| RLS or auth failure | Deny access and log security event |

## Observability

Each job records identifier/version, start/end time, provider, result status, records read/created/skipped, retry count, sanitized error code, and verification result. Never log secrets, authorization headers, private keys, seed phrases, or sensitive account identifiers.

## Production checklist

Confirm owner-only dashboard; RLS and cross-user isolation tests; public market adapter cannot call trading endpoints; no withdrawal/signing code; canonical provider domains; no paid provider enabled without approval; and test/production environments are clearly separated.
