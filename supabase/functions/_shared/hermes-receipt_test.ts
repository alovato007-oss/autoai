import { assertEquals } from "jsr:@std/assert";
import { parseHermesReceipt } from "./hermes-receipt.ts";

const validReceipt = {
  taskId: "5e6c3f08-5a54-4f0b-a9c7-8c0bb14d5c9a",
  hermesRunId: "run-2026-11-28-001",
  nonce: "4fdbda78-bcf5-41b1-a6b9-c7d5db2a20bd",
  status: "succeeded",
  result: { summary: "completed" },
  evidence: { artifact: "test-artifact" },
  startedAt: "2026-11-28T18:00:00Z",
  completedAt: "2026-11-28T18:01:00Z",
};

Deno.test("accepts a complete signed-receipt payload contract", () => {
  const result = parseHermesReceipt(JSON.stringify(validReceipt));
  assertEquals(result.ok, true);
});

Deno.test("rejects malformed JSON", () => {
  assertEquals(parseHermesReceipt("{").ok, false);
});

Deno.test("rejects a receipt without its task-bound nonce", () => {
  const { nonce: _nonce, ...withoutNonce } = validReceipt;
  assertEquals(parseHermesReceipt(JSON.stringify(withoutNonce)).ok, false);
});

Deno.test("rejects unsupported execution statuses", () => {
  assertEquals(
    parseHermesReceipt(JSON.stringify({ ...validReceipt, status: "verified" })).ok,
    false,
  );
});

Deno.test("rejects non-RFC3339 completion timestamps", () => {
  assertEquals(
    parseHermesReceipt(JSON.stringify({ ...validReceipt, completedAt: "tomorrow" })).ok,
    false,
  );
});

Deno.test("rejects array evidence", () => {
  assertEquals(
    parseHermesReceipt(JSON.stringify({ ...validReceipt, evidence: [] })).ok,
    false,
  );
});
