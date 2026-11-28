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
    input = await request.json();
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
  // Prefixing the key with the database-derived tenant prevents cross-tenant
  // collisions in the globally unique mission_key column.
  const missionKey = `${tenant.organizationId}:${requestedMissionKey || `mission-${crypto.randomUUID()}`}`;
  const { data: existing, error: existingError } = await db
    .schema("jarvis")
    .from("missions")
    .select("id,mission_key,status")
    .eq("mission_key", missionKey)
    .eq("organization_id", tenant.organizationId)
    .maybeSingle();
  if (existingError) return json({ error: "Mission lookup failed" }, 500);
  if (existing) return json({ error: "Mission already exists", mission: existing }, 409);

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

  const { data: mission, error: missionError } = await db
    .schema("jarvis")
    .from("missions")
    .insert({
      mission_key: missionKey,
      title,
      objective,
      asset_id: assetId,
      priority,
      status: "planned",
      organization_id: tenant.organizationId,
    })
    .select("id,mission_key,title,status,organization_id")
    .single();
  if (missionError) return json({ error: "Mission creation failed" }, 500);

  const taskKey = `${missionKey}:task-1`;
  const hermesReceiptNonce = crypto.randomUUID();
  const { data: task, error: taskError } = await db
    .schema("jarvis")
    .from("tasks")
    .insert({
      task_key: taskKey,
      mission_id: mission.id,
      title: `Execute: ${title}`,
      action: input.taskAction?.trim() || "execute_mission",
      status: "queued",
      payload: {
        agent_key: input.agentKey?.trim() || "jarvis-default",
        objective,
        requested_by_user_id: tenant.userId,
        hermes_receipt_nonce: hermesReceiptNonce,
        context: input.context ?? {},
      },
    })
    .select("id,task_key,title,status")
    .single();

  if (taskError) {
    await db.schema("jarvis").from("missions").delete()
      .eq("id", mission.id)
      .eq("organization_id", tenant.organizationId);
    return json({ error: "Task creation failed" }, 500);
  }

  const { error: eventError } = await db.schema("jarvis").from("events").insert({
    event_type: "mission.created",
    source: "jarvis-orchestrator-v3",
    mission_id: mission.id,
    task_id: task.id,
    payload: {
      mission_key: missionKey,
      task_key: taskKey,
      organization_id: tenant.organizationId,
      dispatch_state: "awaiting_hermes_runtime",
    },
  });
  if (eventError) {
    await db.schema("jarvis").from("tasks").delete().eq("id", task.id);
    await db.schema("jarvis").from("missions").delete()
      .eq("id", mission.id)
      .eq("organization_id", tenant.organizationId);
    return json({ error: "Mission event could not be recorded" }, 500);
  }

  // Mission creation is not execution. Do not fabricate a successful execution
  // or verification while no authenticated remote Hermes endpoint is available.
  return json({
    mission,
    task,
    state: "QUEUED_FOR_RUNTIME",
    execution_state: "NOT_STARTED",
    verification_state: "NOT_STARTED",
    dispatch_started: false,
    verified: false,
    rule: "Only a signed Hermes execution receipt may advance execution state.",
  }, 202);
});
