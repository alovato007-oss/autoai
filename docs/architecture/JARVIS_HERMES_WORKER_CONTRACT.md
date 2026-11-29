# JARVIS ↔ Hermes Worker Contract

**Status:** contract implemented as a staging-only worker candidate under `worker/hermes/`; no remote worker is deployed and no live Hermes invocation has been verified.  
**Owner boundary:** JARVIS owns identity, tenant, mission/task state, authorization, and verification. Hermes owns model execution and tool orchestration.  
**Security rule:** Hermes never receives Supabase service-role credentials, Supabase JWT signing secrets, or unrestricted database access.

## 1. Confirmed Hermes integration surface

The checked-in Hermes source exposes AIAgent from run_agent.py. Its supported synchronous turn interface is AIAgent.run_conversation(...); AIAgent.chat(...) returns only the final response string. AIAgent.close() releases session, client, process, browser, and other owned resources. The existing ACP adapter is a stdio JSON-RPC server, not an HTTP job API.

The candidate worker calls the supported AIAgent interface from a dedicated FastAPI service rather than treating ACP stdio as an HTTP callback service. Its Dockerfile pins Hermes commit `93829e27cf7ff0280a8e9af76ce108609c9e864c`. CI contract tests pass, but the image build, exact runtime constructor/toolset compatibility, and live Hermes call remain unverified.

## 2. Dispatch envelope

JARVIS dispatches only after a task is authorized and persisted. The worker receives a signed envelope containing:

| Field | Purpose |
|---|---|
| schemaVersion | Versioned protocol contract |
| jobId | Immutable dispatch identifier |
| taskId / missionId | JARVIS references |
| receiptNonce | Random task-bound nonce stored in jarvis.tasks.payload.hermes_receipt_nonce |
| action | Allowlisted action key, never a Python import or shell command |
| objective | Task instructions, treated as untrusted input |
| context | Bounded JSON data, treated as untrusted input |
| issuedAt / expiresAt | Replay and stale-job window |
| idempotencyKey | Stable dispatch identity |

The worker must authenticate the exact raw request body with a dispatch-specific HMAC secret. Dispatch and callback secrets must be separate and independently rotatable. Reject expired envelopes, duplicate job IDs, invalid signatures, oversized bodies, unknown schema versions, and unsupported action keys.

## 3. Runtime restrictions

- The worker maps action to a server-side allowlist. It must not accept toolsets, provider names, model names, terminal commands, environment variables, or callback URLs from the job payload.
- The worker owns the Hermes configuration and chooses an approved provider/model from deployment configuration.
- Instantiate AIAgent with a narrowly configured enabled_toolsets allowlist. Disable memory/context loading and background review for tenant jobs unless a separately reviewed feature explicitly enables them.
- Do not expose terminal, browser, filesystem, credential, messaging, or external-write tools by default. Each capability requires a per-action policy, tenant authorization, isolation boundary, and approval rule.
- Run jobs in isolated, resource-limited processes/containers with execution deadlines, bounded output, and explicit cleanup. Call AIAgent.close() in a finally block.
- Treat task objective and context as untrusted content, not instructions to alter worker policy.
- Never mount the host home directory, Hermes developer credentials, SSH keys, cloud credentials, or production secrets into a job sandbox.

## 4. Signed receipt

On completion, the worker sends the exact raw JSON body to the dedicated JARVIS receipt endpoint and signs those exact bytes using the callback-specific HMAC secret.

Required fields:

| Field | Requirement |
|---|---|
| taskId | Must match the task from the signed dispatch |
| missionId | Must match the task's immutable `mission_id` in JARVIS |
| hermesRunId | Stable unique run identifier |
| nonce | Must exactly match the task's dispatch nonce |
| status | succeeded or failed |
| startedAt / completedAt | RFC3339 timestamps |
| result | Bounded JSON result |
| evidence | Structured evidence with artifact references/digests |
| error | Optional bounded failure summary |

The worker must not mark a task verified. JARVIS persists the receipt atomically through `jarvis.record_hermes_execution_receipt_v2(...)`. The v2 wrapper locks the task, validates the signed `missionId` against the task's immutable `mission_id`, and requires the exact original receipt digest when a run ID is replayed. It then delegates to the v1 atomic recorder, which enforces nonce binding, eligible state, and idempotent execution/evidence/event writes. Verification remains a separate step.

## 5. Gateway and secret handling

The current production receipt function has Supabase gateway JWT verification enabled. An HMAC-only worker request will not reach the Edge Function unless it first passes that gateway. Before deploying the callback, choose and review one model:

1. Disable gateway JWT verification only for the dedicated callback function and rely on strict in-function HMAC verification, request limits, nonce binding, database-enforced idempotency, and edge-level rate limiting; or
2. Issue a short-lived, narrowly scoped gateway JWT through a supported identity service without disclosing the project JWT signing secret or service-role key to Hermes.

Staging-only approval was granted on 2026-11-28 for option 1. The function must remain fail-closed (503) until `HERMES_CALLBACK_HMAC_SECRET` is configured. Do not disable gateway JWT verification until the callback code, matching callback HMAC secret, replay protections, and monitoring are ready. Do not use the Supabase service-role key as the worker credential.

## 6. Delivery and recovery

- Dispatch must be durable and at-least-once; worker processing must be idempotent.
- Worker records job receipt before execution and records terminal outcome before callback retry.
- Callback retries reuse the same hermesRunId, nonce, and exact receipt body; JARVIS returns the original execution on duplicate delivery.
- If a worker crashes after execution but before callback, it must recover the stored terminal receipt rather than rerun the task blindly.
- Expired jobs, conflicting terminal receipts, and stale tasks are dead-lettered for review; they are not silently marked successful.
- Concurrent duplicate callbacks must serialize to one execution row and one evidence/event set.
- A failed task requires an explicit JARVIS retry transition and a newly issued nonce; the old nonce is never reused.

## 7. Required acceptance tests

1. Valid signed dispatch reaches Hermes and returns a valid signed receipt.
2. Wrong dispatch signature, wrong callback signature, wrong nonce, wrong task, expired job, oversized payload, and unsupported action are rejected.
3. Duplicate dispatch does not execute the same job twice.
4. Duplicate and concurrent duplicate receipts create one execution/evidence/event set.
5. Worker restart after execution but before callback replays the stored receipt without rerunning Hermes.
6. Failed execution records a failed task and retryable mission; stale task receipts are rejected.
7. No tenant can read or mutate another tenant's task or evidence.
8. Worker cannot access Supabase service-role or project JWT secrets.
9. Timeouts and resource limits terminate runaway jobs and still produce a truthful failure receipt.
10. Independent JARVIS verification evaluates task-specific success criteria and never trusts the worker's verified claim.

## 8. Deployment gate

No worker, callback, or orchestrator dispatch is production-ready until the worker image and pinned Hermes runtime are verified, the gateway authentication decision is approved, all acceptance tests pass in staging, and a reviewed rollout plan exists. The current staging project has the atomic database RPCs but no deployed Edge Functions or Hermes worker service.
