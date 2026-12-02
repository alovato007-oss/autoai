# AutoAI Capital Cloud City — read-only integration

## What is connected

The Next.js route \`/capital-city\` embeds the Three.js city from \`public/capital-city.html\`.
The browser calls \`/api/capital-city/state\`; that route validates the signed-in Supabase user and forwards the user's access token to the JWT-protected \`capital-city-readonly\` Edge Function.

The Edge Function reads only the canonical \`jarvis\` schema:
- missions, tasks, agents
- approvals, executions, verifications, events
- opportunity and memory counts
- the public \`jarvis_system_state\` projection

The response is deliberately allow-listed. It does not return mission payloads, task payloads/results, agent permission scopes, approval action bodies, execution input/output, event payloads, or memory contents.

## Authorization

The production database contains \`jarvis.capital_city_access\`, a private allowlist table with RLS enabled and no grants to \`anon\` or \`authenticated\`. The Edge Function verifies the caller's Supabase JWT and checks the user ID against that allowlist using its server-only service-role credential.

The Next.js app never receives the service-role key. No new browser secret is required; the app uses its existing Supabase URL and publishable key.

## Read-only boundary

The Edge Function accepts GET only. The dashboard's dispatch and command controls are visibly disabled previews. No mission, approval, execution, payment, email, or CRM mutations are performed by this integration.

## Current limitations

- The visual is live-read-only; it does not dispatch Hermes tasks or approve actions.
- The dashboard refreshes on demand; Realtime subscriptions are a later enhancement.
- The existing Vercel project currently points to a different repository. Do not deploy this branch into that project without correcting the repository link.
