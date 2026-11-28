# AutoAI / JARVIS / Hermes Reverse-Engineering Audit

**Audit date:** 2026-11-28  
**Scope:** GitHub source, production Supabase Edge Functions, production database schema and RLS policies, current tenant-gateway proposal.  
**Safety boundary:** Read-only inspection of production. No production database, function, secret, queue, or deployment changes were made.

## Executive summary

The project began as a reverse-engineering and integration effort across the AutoAI/JARVIS control plane and the separate Hermes execution runtime. The roofing receptionist is a later revenue product and must remain a parallel workstream, not replace the platform mission.

The current evidence shows that the control plane and runtime are not yet connected through a verified, authenticated Hermes execution path. Production contains multiple generations of JARVIS Edge Functions, and the live v3 orchestrator still trusts caller-provided result/evidence when recording execution. The proposed branch corrects the most important direction of travel but is not production-ready.

## System boundaries

- **AutoAI:** Next.js application, API surface, business/product layer, and deployment on Vercel.
- **JARVIS:** orchestration/control plane: missions, tasks, executions, events, evidence, verification, tenant ownership, and status projection.
- **Hermes:** separate agent execution runtime. A remote authenticated endpoint and signed receipt round-trip have not yet been verified.
- **Supabase:** authentication, persistent state, Edge Functions, and tenant data.
- **n8n:** external workflow automation; previously observed core event router was inactive and must not be activated until delivery/error semantics are fixed.
- **Roofing receptionist:** standalone commercial workflow/product; revenue track, not the definition of the whole platform.

## Confirmed production findings

### Edge Function inventory

Production has multiple active JARVIS generations, including:
- `jarvis-orchestrator`
- `jarvis-orchestrator-fixed`
- `jarvis-orchestrator-v3`
- `jarvis-agent-execute`
- `jarvis-agent-execute-v2`
- `jarvis-agent-execute-v3`
- `jarvis-verifier`
- `jarvis-verifier-v2`
- `jarvis-verifier-v3`
- `jarvis-verifier-v4`
- `jarvis-agency-service`
- agency-specific qualifier/verifier/E2E functions
- `jarvis-e2e-runner-once` and `jarvis-e2e-runner-once-v2`

This is version/function sprawl. Before changing production routing, map every caller to the exact function slug and contract. Do not invoke one-time E2E functions as part of this audit.

### Live v3 orchestrator

The deployed `jarvis-orchestrator-v3`:
- Uses the service-role key.
- Does not authenticate the initiating user or derive tenant ownership from `public.users`.
- Looks up assets by `asset_key` without tenant scoping.
- Creates missions without setting `organization_id`.
- Passes caller-supplied result/evidence into the execution recorder.
- Calls verification immediately after that recorder.

### Live v3 execution recorder

The deployed `jarvis-agent-execute-v3`:
- Accepts a task ID and caller-provided success/result/evidence.
- Creates a succeeded execution unless `success === false`.
- Persists caller-supplied evidence.
- Updates task and mission state without a Hermes-authenticated receipt.
- Does not provide an independent proof that Hermes actually performed the work.

### Live verifier

The deployed `jarvis-verifier-v4` checks task completion, execution status, and whether non-empty mission evidence exists. Because the current execution recorder can create those records from caller-supplied values, the verifier's checks do not establish that an independent runtime performed the work. Verification is only as trustworthy as its upstream evidence.

### Production schema

Read-only inspection confirmed these relevant fields:
- `jarvis.missions` has nullable `organization_id`.
- `jarvis.assets` has nullable `organization_id`.
- `jarvis.tasks` belongs to a mission; it does not have its own `organization_id`.
- `jarvis.executions` belongs to a task.
- `jarvis.mission_evidence` belongs to a mission.
- `jarvis.events` stores `event_type`, `source`, optional mission/task IDs, and JSON payload.

### Production RLS

The production policy query found an authenticated SELECT policy on `jarvis.assets` with predicate `true` (unrestricted row visibility for that policy). This is a tenant-isolation blocker and must be corrected through a reviewed migration after a staging reproduction and cross-tenant tests. The query returned no policies for the other inspected JARVIS tables; verify their RLS settings, intended access paths, and service-role usage before changing policies.

## Proposed source-controlled work

Draft PR: https://github.com/alovato007-oss/autoai/pull/34  
Branch: `security/jarvis-tenant-gateway`

The branch adds:
- Database-authoritative tenant authentication using Supabase Auth plus `public.users.organization_id`.
- Tenant-scoped asset/mission lookup and tenant ownership on new missions.
- A queue-only orchestrator response that does not fabricate execution or verification.
- HMAC-SHA256 receipt verification for the proposed Hermes callback.
- Unit tests for tenant-auth and HMAC helpers.

This is a proposed replacement implementation, not a deployed change. The PR's CI run passed, but the current tests primarily cover shared helper contracts; they do not prove the full function/database/runtime round trip. Vercel checks for the commit were mixed, with both successes and failures.

## Blocking issues before merge/deploy

1. **Hermes connectivity:** Locate and inspect the actual Hermes adapter/remote service path; prove how JARVIS dispatches work and how Hermes returns a receipt.
2. **Callback gateway:** The deployed execution function currently has Supabase JWT verification enabled. The HMAC-only callback proposal would also need to satisfy the Supabase JWT gateway unless the function's gateway setting is deliberately changed under an approved design.
3. **Atomic receipt persistence:** The proposed handler writes execution, evidence, task, mission, and event records in separate operations. Add transactional persistence or a durable idempotent recovery strategy.
4. **Replay/concurrency:** Add receipt replay, concurrent duplicate, stale task, wrong-task, wrong-tenant, and malformed timestamp tests.
5. **Verifier integrity:** Verify receipt-to-task-to-mission ownership and bind evidence to an immutable execution receipt; non-empty JSON evidence alone is insufficient.
6. **Schema constraints:** Inspect unique constraints, foreign keys, status constraints, and indexes; validate against an isolated staging project.
7. **Tenant isolation:** Replace the unrestricted assets policy only after staging tests prove cross-tenant SELECT/INSERT/UPDATE/DELETE behavior.
8. **Contract compatibility:** Compare all deployed callers, including agency service, with proposed request/response shapes before replacing active function slugs.
9. **Vercel:** Diagnose each failed deployment/status check separately; do not treat mixed status contexts as a clean deployment.
10. **Operational safety:** Keep production functions, RLS, secrets, queues, and outbound actions unchanged until the above gates pass.

## Execution order

1. Finish repository and deployed-function inventory, including the Hermes repository (its GitHub code search index is currently unavailable).
2. Draw the canonical sequence and data ownership map: user → JARVIS gateway → mission/task → Hermes dispatch → signed receipt → execution/evidence → verifier → dashboard projection.
3. Add staging migrations and deterministic tenant-isolation/receipt integration tests.
4. Reconcile contracts and remove duplicate/legacy function paths only after caller mapping.
5. Verify the roofing receptionist as a separate customer-facing pilot and revenue workstream.

## Current decision

**Do not merge or deploy PR #34 yet. Do not change production RLS or invoke live dispatch/E2E.** Continue reverse-engineering and test the proposed path in staging first.


## Hermes runtime architecture inspected from source

The repository `alovato007-oss/hermes-agent` has a full Python agent runtime, not merely a lightweight job runner. Its README and source describe:
- `run_agent.py` / `AIAgent` as the agent facade and tool-calling conversation runner.
- `agent/` as the turn-loop, provider, memory, context, and session lifecycle implementation.
- `model_tools.py`, `toolsets.py`, and `tools/registry.py` as tool discovery, schema exposure, and dispatch.
- `tools/environments/` as pluggable terminal execution backends (local, Docker, SSH, Modal, Daytona, and Singularity).
- `gateway/` as a long-running messaging gateway with platform adapters, session routing, lifecycle, and delivery handling.
- `acp_adapter/server.py` as a stateful Agent Client Protocol server that manages sessions, prompts, tool updates, and approval callbacks. ACP is a protocol adapter, not evidence by itself of a deployed HTTP job API.
- `cron/` for scheduled jobs and `~/.hermes`-scoped state/configuration, including session and memory data.

The current GitHub repository README attributes the project to Nous Research and links to the upstream Hermes documentation. Its GitHub code-search index is unavailable, so this pass used directly fetched source files and repository documentation rather than indexed search. The next integration step is to inspect the actual ACP launch/transport entrypoint and any custom deployment wrapper in this repository, then define an explicit JARVIS-to-Hermes adapter contract. Do not assume ACP stdio transport is a remote callback API.


### Confirmed ACP launch and transport boundary (direct source inspection)

Further inspection of Hermes `acp_adapter/entry.py` confirms the actual launch path:
- CLI entrypoint: `python -m acp_adapter` → `acp_adapter/__main__.py` → `acp_adapter.entry.main()`.
- The entrypoint loads the Hermes home `.env`, routes logs to stderr (stdout is reserved for ACP JSON-RPC), constructs `HermesACPAgent`, and invokes `asyncio.run(acp.run_agent(agent, use_unstable_protocol=True))`.
- The adapter's `prompt()` method executes the synchronous `AIAgent` turn in a local `ThreadPoolExecutor`, streams ACP session updates, and persists session history through its session manager.
- The ACP auth handshake advertises the configured model provider or a terminal setup flow. It is not a JARVIS service-to-service bearer/HMAC contract.

**Integration consequence:** the checked-in ACP entrypoint is an ACP stdio JSON-RPC server. It does not expose a documented HTTP endpoint for JARVIS to submit a mission or receive a signed execution receipt. Therefore the current JARVIS HMAC callback proposal is not yet connected to this Hermes implementation. We need a separately designed and secured Hermes worker/adapter (or an explicitly implemented HTTP transport) that accepts a constrained job envelope, invokes Hermes through a supported internal interface, and emits an authenticated, idempotent completion receipt. Until that exists and is tested, label Hermes remote execution as unimplemented/unverified and do not deploy the proposed callback function.


## Follow-up engineering and isolated staging validation (2026-11-28)

The branch now includes a stricter Hermes receipt contract and an atomic persistence path:

- `hermes-receipt.ts` requires a task ID, Hermes run ID, task-bound nonce, supported status, and RFC3339 completion timestamp. It rejects malformed JSON, invalid timestamps, array evidence, and unsupported status values.
- The JARVIS orchestrator now creates a random `hermes_receipt_nonce` in each queued task payload. A future worker must receive this nonce only with that task's dispatch envelope and return it inside the signed receipt.
- `jarvis-agent-execute-v3` verifies the HMAC over the exact raw request body, enforces a 256 KiB payload limit, computes a SHA-256 receipt digest, and delegates all persistence to a single database RPC.
- Migration `20261128190000_record_hermes_execution_receipt.sql` adds `jarvis.record_hermes_execution_receipt(jsonb,text)`. The function locks the task and mission, checks the task-bound nonce and eligible state, uses the unique execution key for replay safety, and atomically writes execution, receipt evidence, task/mission state, and event. The RPC is SECURITY DEFINER and executable only by `service_role` (plus database owner).
- Deno unit tests now cover the receipt payload contract and CI includes the new test.

### Staging evidence

The migration was applied to staging project `xwnyixtgybtmiekltpag` only. A transaction-scoped staging test successfully verified:
1. A valid receipt creates exactly one execution, one evidence record, and one event.
2. The task advances to `completed` and mission to `executed`.
3. Replaying the same receipt returns `duplicate: true` and does not create another execution.
4. A receipt with the wrong task nonce is rejected.
5. Test rows were cleaned up; a follow-up count returned zero test organizations and missions.

Staging schema inspection also confirmed RLS is enabled on the JARVIS tables. The staging `jarvis.assets` table has authenticated CRUD policies scoped through `private.current_user_organization_id()`. Other JARVIS tables have no direct policies in staging and therefore remain inaccessible to authenticated users through ordinary RLS-protected access; service-role paths must remain tightly controlled. The staging project currently has **zero deployed Edge Functions**, so an Edge Function-to-Hermes end-to-end test cannot yet run there.

### Latest validation snapshot

- GitHub Actions CI run #141: **passed** (including repository unit tests, Supabase preflight, tenant-auth, Hermes receipt parser, HMAC, TypeScript check, and Next.js build).
- Vercel checks on the latest branch head: **failed across all reported deployment contexts due to build-rate-limit responses**. This is a platform/build-quota blocker, not evidence of an application build failure. No Vercel deployment was promoted.
- PR #34 remains open and draft-only. No production function, production schema, production RLS policy, production secret, queue, or outbound action was changed.

### Remaining hard blockers

1. **Hermes worker transport is still not implemented.** The inspected Hermes ACP entrypoint is stdio JSON-RPC; the task nonce is not yet delivered to a real worker and no signed receipt has been returned by Hermes.
2. **Supabase Edge gateway authentication must be resolved before callback deployment.** Production's existing `jarvis-agent-execute-v3` has JWT verification enabled. HMAC validation inside the function is not reached unless the request first passes the Supabase gateway. A reviewed deployment must either explicitly disable gateway JWT verification for this dedicated HMAC-only callback or implement a separate short-lived gateway JWT credential. Do not expose the service-role key or project JWT secret to Hermes.
3. **The orchestrator's multi-step mission/task/event creation still needs a transaction or durable recovery mechanism.** The receipt write path is atomic; mission creation is not yet.
4. **Verifier integration remains separate.** The current receipt RPC intentionally returns `verified: false`; a verifier must consume immutable receipt metadata and independently evaluate task-specific completion criteria.
5. **The new RPC is installed in staging but the proposed Edge Function is not deployed there.** Add staging integration tests for auth gateway behavior, HMAC round-trip, replay/concurrency, wrong task, stale task, and failure recovery before deployment approval.
6. **Production RLS remediation remains a separate reviewed migration.** Staging's scoped asset policies are a reference; do not assume production has the same policy state.
7. **Vercel build quota must be cleared or the deployment checks consolidated.** Avoid repeatedly triggering builds while rate-limited.

**Current decision:** the atomic receipt persistence layer is now staged and smoke-tested, but the platform still cannot claim remote Hermes execution. Keep PR #34 draft-only and production unchanged until the worker transport, gateway authentication, orchestration transaction, verifier, and full staging round-trip are complete.


## Superseding update — atomic orchestration and failure-path validation

The earlier follow-up section listed mission/task/event creation as still non-atomic. That item is now addressed in the draft branch:

- Migration `20261128193000_create_tenant_mission_atomic.sql` adds `jarvis.create_tenant_mission(...)`, a service-role-only SECURITY DEFINER transaction that validates the requesting user's database organization membership, checks asset ownership inside the transaction, and atomically creates the mission, first task, task-bound Hermes nonce, and creation event.
- The RPC response deliberately exposes only mission/task display fields; it does not return the task payload or receipt nonce.
- `jarvis-orchestrator-v3` now uses this RPC instead of separate mission/task/event writes and compensating deletes. It validates request size, object context, and bounded action/agent identifiers.
- The migration was applied to staging project `xwnyixtgybtmiekltpag`. A transaction-scoped test passed for successful tenant-owned mission creation, task nonce persistence, event creation, no nonce leakage in the response, and rejection of an asset owned by another organization. Test rows were cleaned up.
- A second staging test passed for failed Hermes receipts: execution/evidence/event were persisted, task became `failed`, mission became `retry`, and a new run against the stale failed task was rejected. Earlier staging tests passed successful receipt, duplicate replay, and wrong-nonce rejection.

Latest code commit CI run #145: **passed**. Vercel checks remain failed due to build-rate-limit responses. The latest changes are still source-controlled on the draft PR; only the two SQL RPC migrations were applied to staging. No Edge Functions have been deployed to staging or production.

The remaining engineering gates are now: implement the Hermes worker transport; resolve Supabase gateway JWT handling for the HMAC callback; deploy the proposed Edge Functions to staging only after that auth design is approved; test HMAC/gateway round-trip and concurrent replay; connect an independent verifier to immutable receipt data; complete production caller and RLS review; and clear Vercel build quota. PR #34 must remain draft-only and production unchanged.


## Request-boundary validation update

The orchestrator now uses `supabase/functions/_shared/mission-input.ts` to validate and normalize untrusted mission JSON before any database write. The parser rejects non-object bodies, non-string title/objective and optional string fields, unsupported priorities, oversized identifiers, and non-object context. Deno tests cover the valid/default path and malformed request cases, and the CI workflow now runs those tests. This closes the runtime type-coercion gap where JSON values such as numeric `title` or `assetKey` could otherwise trigger an unhandled `.trim()` exception.


## Final staging and deployment-context checks

- A further staging transaction test verified that a valid user from organization A cannot call the mission RPC for organization B; the RPC rejected the request and created no mission. Cleanup was confirmed.
- The Vercel connector currently exposes one Hobby team and one linked project (`agentic-ai-task-orchestrator`); it returns no `autoai` project and no linked Git project for `alovato007-oss/autoai`. The GitHub commit statuses still show Vercel build-rate-limit failures for multiple `autoai-*` contexts. This means the current Vercel connection does not expose the affected projects for direct diagnosis or remediation. Do not create a replacement Vercel project or trigger a production deployment as a workaround.
- The latest code-bearing commit `eee08fe` has GitHub Actions CI run #151 completed successfully. The later commit `a1b2ab1` only adds audit documentation; it has no separate workflow run returned yet.



## Worker contract artifact

Added `docs/architecture/JARVIS_HERMES_WORKER_CONTRACT.md` as the implementation contract for the next runtime workstream. It specifies the confirmed AIAgent entrypoint, task-bound signed dispatch, separate dispatch/callback secrets, restricted toolset policy, process isolation, signed receipt shape, recovery/idempotency, gateway-auth decision, and ten acceptance tests. It is a design artifact, not an implemented or deployed worker.
