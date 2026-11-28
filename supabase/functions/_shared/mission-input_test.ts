import { assertEquals } from "jsr:@std/assert";
import { parseMissionInput } from "./mission-input.ts";

const valid = {
  title: "  Create a demo  ",
  objective: "  Build a safe draft demo  ",
  priority: "high",
  context: { source: "test" },
};

Deno.test("normalizes a valid mission request and applies safe defaults", () => {
  const result = parseMissionInput(valid);
  assertEquals(result.ok, true);
  if (result.ok) {
    assertEquals(result.input.title, "Create a demo");
    assertEquals(result.input.taskAction, "execute_mission");
    assertEquals(result.input.agentKey, "jarvis-default");
    assertEquals(result.input.priority, "high");
  }
});

Deno.test("rejects non-object request bodies", () => {
  assertEquals(parseMissionInput([]).ok, false);
  assertEquals(parseMissionInput(null).ok, false);
});

Deno.test("rejects non-string title and objective values", () => {
  assertEquals(parseMissionInput({ ...valid, title: 7 }).ok, false);
  assertEquals(parseMissionInput({ ...valid, objective: {} }).ok, false);
});

Deno.test("rejects invalid priority values", () => {
  assertEquals(parseMissionInput({ ...valid, priority: "urgent" }).ok, false);
});

Deno.test("rejects non-string asset keys and oversized mission keys", () => {
  assertEquals(parseMissionInput({ ...valid, assetKey: 42 }).ok, false);
  assertEquals(parseMissionInput({ ...valid, missionKey: "x".repeat(101) }).ok, false);
});

Deno.test("rejects array context", () => {
  assertEquals(parseMissionInput({ ...valid, context: [] }).ok, false);
});
