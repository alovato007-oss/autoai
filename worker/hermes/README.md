# JARVIS Hermes Worker (staging candidate)

This service is a dedicated transport adapter. It is not yet a production deployment. The Docker image pins the Hermes runtime to commit `93829e27cf7ff0280a8e9af76ce108609c9e864c`.

## Security and runtime

- Dispatch and callback use separate HMAC secrets.
- Callback URL, model, provider, and credentials come only from deployment environment, never the job envelope.
- The worker explicitly enables an empty Hermes toolset allowlist (`[]`); tenant jobs therefore receive no Hermes tools.
- The worker disables Hermes context files, identity loading, memory, and background review for tenant jobs.
- Jobs are claimed and terminal receipts persisted in SQLite WAL mode before callback delivery. The database must be on a persistent, encrypted volume; ephemeral container storage is not acceptable.
- The container runs as an unprivileged UID. Production must additionally apply CPU/memory/PID limits, read-only root filesystem, no-new-privileges, restricted egress, and a dedicated persistent volume.
- A duplicate terminal dispatch replays the stored receipt. A duplicate while status is running returns 409 for operator recovery; it never silently reruns Hermes.

## Required environment

- `HERMES_MODEL`, `HERMES_PROVIDER`, `HERMES_API_KEY` (or provider-specific Hermes configuration)
- `JARVIS_DISPATCH_HMAC_SECRET`
- `HERMES_CALLBACK_HMAC_SECRET`
- `JARVIS_RECEIPT_URL` (fixed deployment configuration)
- `HERMES_WORKER_DB` (persistent volume path)

Never provide Supabase service-role keys, JWT signing secrets, or database credentials to this worker.

## Protocol

POST the exact JSON dispatch envelope documented in `docs/architecture/JARVIS_HERMES_WORKER_CONTRACT.md` to `/v1/jobs`, with `X-Jarvis-Signature: sha256=<hex HMAC-SHA256>`. The callback signs the exact receipt bytes with `X-Hermes-Signature`. Each receipt carries both `taskId` and `missionId`; JARVIS checks that the mission is the task's persisted parent and that duplicate run IDs replay the exact same receipt digest.

## Important staging gate

The worker currently supports one text-only `summarize` action. It must be tested against the exact pinned Hermes package revision and the deployed staging callback before any production rollout. Use a durable volume and platform-level resource/egress restrictions. Do not expose this service publicly until network ingress and rate limiting are configured.
