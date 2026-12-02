# AutoAI / JARVIS

AutoAI is the application layer for a JARVIS-powered business automation system.

## Architecture

- **Next.js** — web application and API routes
- **Supabase** — authentication, operational data, and database-backed automation state
- **OpenAI** — AI scoring and agent intelligence
- **Stripe** — revenue and subscription infrastructure
- **n8n** — external workflow automation
- **Vercel** — application deployment

## Runtime flow

`User → Next.js → API → Supabase / OpenAI / Stripe → JARVIS state → Dashboard`

The `jarvis` operational data model is the source of truth for missions, tasks, executions, evidence, and verification. The Capital City dashboard API returns a read-only projection of that operational state.

## Capital Cloud City

The authenticated executive 3D headquarters is available at `/capital-city`. It presents the White House as the executive office and the Capitol as JARVIS central intelligence.

The first live integration is read-only:
- `/api/capital-city/state` validates the signed-in session.
- The `capital-city-readonly` Supabase Edge Function checks the private owner allowlist and reads the canonical `jarvis` schema.
- The browser receives a safe summary only; mission payloads, credentials, memory contents, and execution output are not exposed.
- Dispatch, approvals, payments, email, CRM writes, and Hermes execution are not enabled by this dashboard.

See [the Capital Cloud City integration notes](docs/architecture/capital-cloud-city-read-only-integration.md).

## Local setup

1. Install Node.js 20+ and pnpm 9.
2. Copy `.env.example` to `.env.local`.
3. Fill in the required Supabase, OpenAI, and Stripe values.
4. Run `pnpm install`.
5. Run `pnpm dev`.

## Validation

```bash
pnpm exec tsc --noEmit
pnpm lint
pnpm test
pnpm build
```

Never commit `.env*` secrets, service-role keys, Stripe secrets, OpenAI keys, or generated build artifacts.
