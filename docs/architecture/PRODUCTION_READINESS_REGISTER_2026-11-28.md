# AutoAI Production Readiness Register — 2026-11-28

**Release decision: HOLD — not production-ready.** PR #34 remains draft-only. No production deployment, production database change, production secret change, n8n activation, or customer-facing workflow activation is authorized by this register.

## Architecture and ownership

- AutoAI: product surface and business operating platform.
- JARVIS: control plane for identity, tenant scope, missions, tasks, dispatch authorization, state, evidence, and independent verification.
- Hermes: isolated execution runtime; never receives Supabase service-role credentials or JWT signing secrets.
- Supabase: authentication and persistence.
- n8n: integration automation; keep inactive until persistence and failure handling are corrected.
- Second Brain: version-controlled operational knowledge and runbooks.

## Verified status

| Workstream | Evidence / status | Release gate |
|---|---|---|
| Tenant auth and mission input validation | Helpers, strict input parser, and tests are in PR #34 | Re-run full CI after every code change |
| Atomic mission creation | Staging-only RPC applied and transaction-tested for tenant membership, asset ownership, mission/task/event creation, and nonce non-disclosure | HTTP Edge Function round-trip outstanding |
| Atomic Hermes receipt persistence | Staging-only RPC tested for valid receipt, duplicate replay, wrong nonce, stale task, failure, and state/evidence/event consistency | HTTP callback round-trip outstanding |
| Hermes worker candidate | `worker/hermes/` contains FastAPI transport, strict signed envelope, SQLite receipt persistence, callback HMAC, and a single `summarize` action | CI contract tests pass; real Hermes invocation and image build not yet proven |
| Hermes runtime | Dockerfile pins Hermes source commit `93829e27cf7ff0280a8e9af76ce108609c9e864c` | Confirm package installation, exact AIAgent constructor, and allowlisted toolset at runtime |
| Supabase callback gateway | Existing callback route has gateway JWT verification enabled; HMAC alone cannot bypass gateway | Select and review gateway auth design; do not share project secrets |
| Staging Edge Functions | Staging project currently has zero deployed Edge Functions | Deploy proposed functions to staging only after auth decision |
| Independent verifier | Task-specific verification against immutable authenticated receipt evidence is not yet proven | Add verifier contract and integration tests |
| Production RLS | Audit found an authenticated SELECT policy on `jarvis.assets` with predicate `true` | Full production policy/grant audit and separate reviewed remediation |
| Legacy function generations | Multiple orchestrator/executor/verifier generations exist | Map callers and contracts before any deprecation |
| Vercel | CI succeeds; Vercel deployment checks fail on build-rate limits; connected workspace does not expose the AutoAI project | Resolve project/team quota and access; no workaround deployment |
| n8n | Core router inactive; downstream failure and persistence defects remain | Repair and test before activation |
| Roofing receptionist | Prototype tests passed; live xAI/Twilio/Cal.com validation and credentials outstanding | Test in isolated environment before customer use |
| Commercial readiness | No paying customer or collected revenue verified | Complete onboarding, billing, support, and customer acceptance path |

## Latest CI evidence

GitHub Actions CI run **#163** completed successfully on the current PR head. The job passed unit tests, Python Hermes worker contract tests, Deno preflight/input/auth/receipt/HMAC tests, type checking, and Next.js build. This validates the checked-in tests and build only; it does not prove live Hermes execution, Supabase Edge Function integration, or Vercel deployment. Vercel status contexts remain failed due to build-rate-limit responses.

## Worker safety boundary

The worker accepts a versioned exact-field dispatch envelope signed over raw bytes with a dispatch-specific HMAC secret. Callback uses a separate HMAC secret and fixed deployment-configured URL. Only the `summarize` action is accepted. Hermes is configured for the `reasoning` toolset only, with context/memory/background loading disabled. Tenant objective and context are untrusted data.

Terminal receipt bytes are persisted before callback delivery. The worker uses SQLite WAL; production requires an encrypted persistent volume, tested backup/restore, resource limits, read-only root filesystem, no-new-privileges, restricted egress, authenticated/rate-limited ingress, and monitoring. A running duplicate returns 409 for operator recovery; it must not silently rerun a job.

**Important:** CI contract tests do not validate that the pinned Hermes package exposes the exact constructor arguments or that `reasoning` is a safe, available toolset. The Docker image has not yet been built and the worker has not completed a signed staging round-trip.

## Staging gates before production review

- [ ] Build the worker Docker image using the pinned Hermes revision.
- [ ] Run the worker against the pinned Hermes source and confirm constructor/API compatibility.
- [ ] Audit the exact `reasoning` toolset contents; prove no terminal, browser, filesystem, messaging, credential, or external-write tools are exposed.
- [ ] Decide and review Supabase gateway authentication for callback. Keep gateway JWT verification enabled until an approved alternative is implemented.
- [ ] Deploy orchestrator and callback Edge Functions to staging with staging-only secrets.
- [ ] Prove authenticated tenant mission creation → signed dispatch → Hermes run → signed callback → atomic receipt persistence → independent verification.
- [ ] Test invalid signatures, expiry, oversized payload, unsupported action, wrong task/nonce, duplicate/concurrent dispatch, duplicate/concurrent callback, failure, stale task, callback outage, worker restart, and recovery.
- [ ] Implement independent verifier rules based on task-specific acceptance criteria and immutable receipt evidence.
- [ ] Audit staging RLS, grants, RPC execute privileges, function settings, and security findings.
- [ ] Map every production caller to the exact legacy function slug and request/response contract.
- [ ] Prepare a separate production RLS migration and rollback plan; obtain review and explicit approval before applying.
- [ ] Resolve AutoAI Vercel project access/build quota and obtain clean deployment checks.
- [ ] Repair n8n router persistence and downstream error semantics; test before activation.
- [ ] Complete roofing receptionist credential setup, test calls, booking, failure recovery, billing, and customer support runbooks.

## Production rollout order

1. Freeze and tag the reviewed candidate; require green CI and peer review.
2. Back up production data/schema and inventory function configuration, secret names, RLS policies, grants, and callers.
3. Apply only reviewed migrations in an approved window; verify tenant isolation and rollback.
4. Deploy orchestrator and callback in isolated mode with reviewed gateway auth and monitoring.
5. Deploy worker with separate credentials, durable encrypted storage, resource limits, and restricted network egress.
6. Run synthetic tests with a dedicated test tenant and no customer side effects.
7. Enable a small allowlisted internal workload; monitor latency, retries, failures, duplicates, and verifier disagreements.
8. Enable customer workflows only after sign-off, billing/webhook checks, support runbooks, and incident response are ready.

## Rollback and incident response

Stop dispatch first. Preserve queued jobs, immutable receipts, and event history. Keep callback persistence available long enough to reconcile in-flight work. Roll back worker/application images to the last tagged candidate; do not reverse schema changes without a reviewed migration. Rotate dispatch and callback HMAC secrets independently if compromised. Disable affected tenant/action permissions on suspected cross-tenant access. Record affected task IDs, evidence digests, timeline, and recovery decisions.

**Current decision: HOLD.** Next technical milestone is a successful pinned-Hermes worker image/runtime test and full signed staging round-trip. Production remains unchanged.
