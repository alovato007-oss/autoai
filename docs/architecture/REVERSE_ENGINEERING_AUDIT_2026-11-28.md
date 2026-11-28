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
