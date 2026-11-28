import { createClient } from "npm:@supabase/supabase-js@2";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { authenticateTenant } from "../_shared/tenant-auth.ts";
import { createSupabaseTenantAuthDependencies } from "../_shared/supabase-tenant-auth.ts";
import { parseMissionInput } from "../_shared/mission-input.ts";

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const MAX_REQUEST_BYTES = 64 * 1024;
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

Deno.serve(async (request: Request) => {
  if (request.method !== "POST") return json({ error: "POST required" }, 405);
  if (!supabaseUrl || !serviceRoleKey) {
    return json({ error: "Server configuration is incomplete" }, 500);
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (declaredLength > MAX_REQUEST_BYTES) return json({ error: "Request is too large" }, 413);
  const rawBody = await request.text();
  if (new TextEncoder().encode(rawBody).byteLength > MAX_REQUEST_BYTES) {
    return json({ error: "Request is too large" }, 413);
  }

  const db = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const tenant = await authenticateTenant(
    request,
    createSupabaseTenantAuthDependencies(db),
  );
  if (!tenant.ok) return json({ error: tenant.error }, tenant.status);

  let requestBody: unknown;
  try {
    requestBody = JSON.parse(rawBody);
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  const parsed = parseMissionInput(requestBody);
  if (!parsed.ok) return json({ error: parsed.error }, 400);
  const input = parsed.input;

  const requestedMissionKey = input.missionKey;
  const missionKey = `${tenant.organizationId}:${requestedMissionKey || `mission-${crypto.randomUUID()}`}`;
  let assetId: string | null = null;
  if (input.assetKey) {
    const { data: asset, error: assetError } = await db
      .schema("jarvis")
      .from("assets")
      .select("id")
      .eq("asset_key", input.assetKey)
      .eq("organization_id", tenant.organizationId)
      .maybeSingle();
    if (assetError) return json({ error: "Asset lookup failed" }, 500);
    // Do not disclose whether an asset key exists in another tenant.
    if (!asset) return json({ error: "Asset not found for this organization" }, 404);
    assetId = asset.id;
  }

  const hermesReceiptNonce = crypto.randomUUID();
  const { data, error } = await db.schema("jarvis").rpc("create_tenant_mission", {
    p_organization_id: tenant.organizationId,
    p_requested_by_user_id: tenant.userId,
    p_mission_key: missionKey,
    p_title: input.title,
    p_objective: input.objective,
    p_priority: input.priority,
    p_asset_id: assetId,
    p_task_action: input.taskAction,
    p_agent_key: input.agentKey,
    p_context: input.context,
    p_hermes_receipt_nonce: hermesReceiptNonce,
  });

  if (error) {
    if (error.code === "23505") return json({ error: "Mission already exists" }, 409);
    if (error.code === "42501") return json({ error: "Mission or asset is not authorized for this organization" }, 403);
    if (error.code === "22023") return json({ error: "Invalid mission request" }, 400);
    return json({ error: "Mission could not be created" }, 500);
  }

  // Creation is not execution. The RPC intentionally returns no receipt nonce
  // and does not claim dispatch, execution, or verification.
  return json(data, 202);
});
