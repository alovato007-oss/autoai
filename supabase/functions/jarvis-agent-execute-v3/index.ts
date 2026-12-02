import { createClient } from "npm:@supabase/supabase-js@2";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { parseHermesReceipt } from "../_shared/hermes-receipt.ts";
import { verifyHmacSha256 } from "../_shared/verify-hmac.ts";

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const receiptSecret = Deno.env.get("HERMES_CALLBACK_HMAC_SECRET");
const MAX_RECEIPT_BYTES = 256 * 1024;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");
}

Deno.serve(async (request: Request) => {
  if (request.method !== "POST") return json({ error: "POST required" }, 405);
  if (!supabaseUrl || !serviceRoleKey || !receiptSecret) {
    return json({ error: "Hermes receipt endpoint is not configured" }, 503);
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (declaredLength > MAX_RECEIPT_BYTES) {
    return json({ error: "Receipt payload is too large" }, 413);
  }

  // HMAC is checked against the exact raw body before JSON parsing or mutation.
  const rawBody = await request.text();
  if (new TextEncoder().encode(rawBody).byteLength > MAX_RECEIPT_BYTES) {
    return json({ error: "Receipt payload is too large" }, 413);
  }

  const signatureValid = await verifyHmacSha256(
    receiptSecret,
    rawBody,
    request.headers.get("x-hermes-signature"),
  );
  if (!signatureValid) return json({ error: "Invalid Hermes receipt signature" }, 401);

  const parsed = parseHermesReceipt(rawBody);
  if (!parsed.ok) return json({ error: parsed.error }, 400);

  const receipt = parsed.receipt;
  const receiptSha256 = await sha256Hex(rawBody);
  const db = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // The RPC is one database transaction: execution, immutable receipt evidence,
  // task/mission state, and event are committed together or not at all.
  const { data, error } = await db.schema("jarvis").rpc(
    "record_hermes_execution_receipt_v2",
    {
      p_receipt: receipt,
      p_receipt_sha256: receiptSha256,
    },
  );

  if (error) {
    if (error.code === "P0002") return json({ error: "Unknown task" }, 404);
    if (error.code === "42501") return json({ error: "Receipt task binding failed" }, 403);
    if (error.code === "55000") return json({ error: "Task is not eligible for this receipt" }, 409);
    if (error.code === "22023") return json({ error: "Invalid receipt contract" }, 400);
    return json({ error: "Hermes receipt could not be committed" }, 500);
  }

  const result = data as {
    execution_id: string;
    status: "succeeded" | "failed";
    duplicate: boolean;
  };
  return json({
    execution_id: result.execution_id,
    state: result.status === "succeeded" ? "EXECUTED" : "RETRY",
    duplicate: result.duplicate,
    verified: false,
    next: result.status === "succeeded" ? "verification_required" : "retry",
  });
});
