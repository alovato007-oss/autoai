import { createClient } from "npm:@supabase/supabase-js@2";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { verifyHmacSha256 } from "../_shared/verify-hmac.ts";

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const receiptSecret = Deno.env.get("HERMES_EXECUTION_SECRET");
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

type HermesReceipt = {
  taskId?: string;
  hermesRunId?: string;
  status?: "succeeded" | "failed";
  result?: unknown;
  evidence?: Record<string, unknown>;
  startedAt?: string;
  completedAt?: string;
};

Deno.serve(async (request: Request) => {
  if (request.method !== "POST") return json({ error: "POST required" }, 405);
  if (!supabaseUrl || !serviceRoleKey || !receiptSecret) {
    return json({ error: "Hermes receipt endpoint is not configured" }, 503);
  }

  const rawBody = await request.text();
  const signatureValid = await verifyHmacSha256(
    receiptSecret,
    rawBody,
    request.headers.get("x-hermes-signature"),
  );
  if (!signatureValid) return json({ error: "Invalid Hermes receipt signature" }, 401);

  let receipt: HermesReceipt;
  try {
    receipt = JSON.parse(rawBody);
  } catch {
    return json({ error: "Invalid JSON receipt" }, 400);
  }
  if (
    !receipt.taskId ||
    !receipt.hermesRunId ||
    !["succeeded", "failed"].includes(receipt.status ?? "") ||
    !receipt.completedAt ||
    Number.isNaN(Date.parse(receipt.completedAt))
  ) {
    return json({ error: "Receipt is missing required execution fields" }, 400);
  }

  const db = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: task, error: taskError } = await db
    .schema("jarvis")
    .from("tasks")
    .select("id,task_key,mission_id,payload")
    .eq("id", receipt.taskId)
    .maybeSingle();
  if (taskError) return json({ error: "Task lookup failed" }, 500);
  if (!task) return json({ error: "Unknown task" }, 404);

  const executionKey = `${task.task_key}:hermes:${receipt.hermesRunId}`;
  const { data: previous, error: previousError } = await db
    .schema("jarvis")
    .from("executions")
    .select("id,status")
    .eq("execution_key", executionKey)
    .maybeSingle();
  if (previousError) return json({ error: "Execution lookup failed" }, 500);
  if (previous) {
    return json({ execution_id: previous.id, state: previous.status, duplicate: true }, 200);
  }

  const succeeded = receipt.status === "succeeded";
  const evidence = receipt.evidence ?? {};
  const { data: execution, error: executionError } = await db
    .schema("jarvis")
    .from("executions")
    .insert({
      execution_key: executionKey,
      task_id: task.id,
      status: succeeded ? "succeeded" : "failed",
      input: task.payload,
      output: succeeded
        ? {
          result: receipt.result ?? null,
          evidence,
          hermes: { run_id: receipt.hermesRunId },
        }
        : null,
      error: succeeded ? null : "Hermes reported execution failure",
      started_at: receipt.startedAt && !Number.isNaN(Date.parse(receipt.startedAt))
        ? receipt.startedAt
        : new Date().toISOString(),
      completed_at: receipt.completedAt,
    })
    .select("id,execution_key,status,completed_at")
    .single();
  if (executionError) return json({ error: "Execution receipt could not be persisted" }, 500);

  if (succeeded) {
    const { error: evidenceError } = await db.schema("jarvis").from("mission_evidence")
      .insert({
        mission_id: task.mission_id,
        evidence_type: "hermes_execution_receipt",
        source: "jarvis-agent-execute-v3",
        payload: {
          execution_id: execution.id,
          hermes_run_id: receipt.hermesRunId,
          result: receipt.result ?? null,
          evidence,
        },
      });
    if (evidenceError) return json({ error: "Execution evidence could not be persisted" }, 500);
  }

  const { error: taskUpdateError } = await db.schema("jarvis").from("tasks")
    .update({
      status: succeeded ? "completed" : "failed",
      result: {
        execution_id: execution.id,
        hermes_run_id: receipt.hermesRunId,
        result: receipt.result ?? null,
      },
      updated_at: new Date().toISOString(),
    })
    .eq("id", task.id);
  if (taskUpdateError) return json({ error: "Task state could not be updated" }, 500);

  const { error: missionUpdateError } = await db.schema("jarvis").from("missions")
    .update({
      status: succeeded ? "executed" : "retry",
      completed_at: succeeded ? receipt.completedAt : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", task.mission_id);
  if (missionUpdateError) return json({ error: "Mission state could not be updated" }, 500);

  await db.schema("jarvis").from("events").insert({
    event_type: succeeded ? "mission.executed" : "mission.execution_failed",
    source: "jarvis-agent-execute-v3",
    mission_id: task.mission_id,
    task_id: task.id,
    payload: {
      execution_id: execution.id,
      hermes_run_id: receipt.hermesRunId,
      receipt_signature_verified: true,
    },
  });

  return json({
    execution,
    mission_id: task.mission_id,
    state: succeeded ? "EXECUTED" : "RETRY",
    verified: false,
    next: succeeded ? "verification_required" : "retry",
  }, 200);
});
