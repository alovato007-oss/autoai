import { assertEquals } from "jsr:@std/assert";
import { parseHermesReceipt } from "./hermes-receipt.ts";

const validReceipt = {
  taskId: "5e6c3f08-5a54-4f0b-a9c7-8c0bb14d5c9a",
  missionId: "7c0f0a54-1b2d-4f65-9c08-a90efbd9e321",
  hermesRunId: "run-2026-11-28-001",
  nonce: "4fdbda78-bcf5-41b1-a6b9-c7d5db2a20bd",
  status: "succeeded",
  result: { summary: "completed" },
  evidence: { artifact: "test-artifact" },
  startedAt: "2026-11-28T18:00:00Z",
  completedAt: "2026-11-28T18:01:00Z",
};

Deno.test("accepts a complete receipt bound to both task and mission", () => {
  assertEquals(parseHermesReceipt(JSON.stringify(validReceipt)).ok, true);
});

Deno.test("rejects malformed JSON", () => {
  assertEquals(parseHermesReceipt("{").ok, false);
});

Deno.test("rejects a receipt without its task-bound nonce", () => {
  const { nonce: _nonce, ...withoutNonce } = validReceipt;
  assertEquals(parseHermesReceipt(JSON.stringify(withoutNonce)).ok, false);
});

Deno.test("rejects a receipt without its mission binding", () => {
  const { missionId: _missionId, ...withoutMission } = validReceipt;
  assertEquals(parseHermesReceipt(JSON.stringify(withoutMission)).ok, false);
});

Deno.test("rejects unsupported execution statuses", () => {
  assertEquals(
    parseHermesReceipt(JSON.stringify({ ...validReceipt, status: "verified" })).ok,
    false,
  );
});

Deno.test("rejects non-RFC3339 execution timestamps", () => {
  assertEquals(
    parseHermesReceipt(JSON.stringify({ ...validReceipt, completedAt: "tomorrow" })).ok,
    false,
  );
});

Deno.test("rejects completion before execution start", () => {
  assertEquals(
    parseHermesReceipt(JSON.stringify({
      ...validReceipt,
      startedAt: "2026-11-28T18:02:00Z",
      completedAt: "2026-11-28T18:01:00Z",
    })).ok,
    false,
  );
});

Deno.test("rejects array evidence", () => {
  assertEquals(
    parseHermesReceipt(JSON.stringify({ ...validReceipt, evidence: [] })).ok,
    false,
  );
});
