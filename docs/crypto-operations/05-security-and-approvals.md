# 05 — Security, permissions, and approvals

## Security baseline

- Private owner-only dashboard behind existing AutoAI authentication.
- Server-side authorization on every private endpoint.
- Supabase RLS enabled and tested for every private crypto record.
- Secrets only in server-side secret storage; never in browser bundles or Git.
- Never store wallet seed phrases, private keys, recovery codes, or exchange passwords.
- Use read-only credentials only when required, with minimum scopes.
- Audit integration changes, approvals, and future transaction preparation.
- Validate all external provider responses and rate-limit ingestion endpoints.
- Treat external content as untrusted input.

## Initial permission policy

| Capability | Policy |
|---|---|
| View public market data | Allowed |
| Discover public opportunities | Allowed |
| Save opportunity for review | Allowed |
| Mark opportunity verified | Evidence and review required |
| Record confirmed payout | Receipt / transaction evidence required |
| Read wallet balance | Not connected by default |
| Create exchange order | Disabled |
| Sign or broadcast wallet transaction | Disabled |
| Withdraw or transfer assets | Disabled |
| Spend money or subscribe to paid provider | Explicit owner approval |

## Approval flow

JARVIS proposes action → classify read-only or financial → validate source and scope → read-only tasks may execute → financial action is blocked by default → create a specific approval request → owner reviews exact action → manual execution outside automation for initial release → reconcile receipt and audit.

An approval must state exact action, asset, quantity, USD estimate, source, destination, network, fee, provider, permissions, irreversibility, risk, expiration, and verification method. Approval is specific to one action; a general instruction is not authorization to trade or transfer.

## Threats

Fake reward campaigns, impersonated providers, phishing, wallet drainers, prompt injection, API key leakage, excessive permissions, duplicate ledger entries, stale prices, misclassified transfers, and repeated automation loops.

## Incident response

Disable affected provider/workflow, preserve evidence, revoke exposed credentials through the provider, inspect audit records, and notify the owner. Never attempt an automated recovery transaction.
