import { createClient } from "npm:@supabase/supabase-js@2";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { authenticateTenant } from "../_shared/tenant-auth.ts";
import { createSupabaseTenantAuthDependencies } from "../_shared/supabase-tenant-auth.ts";

type Input = {
  missionKey?: string;
  title?: string;
  objective?: string;
  assetKey?: string;
  priority?: "low" | "normal" | "high" | "critical";
  taskAction?: string;
  agentKey?: string;
  context?: Record<string, unknown>;
};

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const MAX_REQUEST_BYTES = 64 * 1024;
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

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

  let input: Input;
  try {
    const parsed: unknown = JSON.parse(rawBody);
    if (!isRecord(parsed)) return json({ error: "Request must be a JSON object" }, 400);
    input = parsed as Input;
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const title = input.title?.trim();
  const objective = input.objective?.trim();
  if (!title || !objective) {
    return json({ error: "title and objective are required" }, 400);
  }
  if (title.length > 160 || objective.length > 8000) {
    return json({ error: "title or objective exceeds the allowed length" }, 400);
  }

  const priority = input.priority ?? "normal";
  if (!["low", "normal", "high", "critical"].includes(priority)) {
    return json({ error: "Invalid priority" }, 400);
  }

  const requestedMissionKey = input.missionKey?.trim();
  if (requestedMissionKey && requestedMissionKey.length > 100) {
    return json({ error: "missionKey is too long" }, 400);
  }
  if (input.taskAction !== undefined &&
      (typeof input.taskAction !== "string" || input.taskAction.trim().length > 120)) {
    return json({ error: "taskAction must be a string of at most 120 characters" }, 400);
  }
  if (input.agentKey !== undefined &&
      (typeof input.agentKey !== "string" || input.agentKey.trim().length > 120)) {
    return json({ error: "agentKey must be a string of at most 120 characters" }, 400);
  }
  const context = input.context ?? {};
  if (!isRecord(context)) return json({ error: "context must be a JSON object" }, 400);

  const missionKey = `${tenant.organizationId}:${requestedMissionKey || `mission-${crypto.randomUUID()}`}`;
  let assetId: string | null = null;
  if (input.assetKey?.trim()) {
    const { data: asset, error: assetError } = await db
      .schema("jarvis")
      .from("assets")
      .select("id")
      .eq("asset_key", input.assetKey.trim())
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
    p_title: title,
    p_objective: objective,
    p_priority: priority,
    p_asset_id: assetId,
    p_task_action: input.taskAction?.trim() || "execute_mission",
    p_agent_key: input.agentKey?.trim() || "jarvis-default",
    p_context: context,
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
