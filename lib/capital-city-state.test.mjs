import test from "node:test";
import assert from "node:assert/strict";
import { buildCapitalCitySnapshot } from "./capital-city-state.mjs";

test("summarizes live mission, agent, approval, and execution states", () => {
  const result = buildCapitalCitySnapshot({
    missions: [
      { id: "m1", title: "Build city dashboard", status: "in_progress", priority: "high" },
      { id: "m2", title: "Verify integrations", status: "verified", priority: "medium" },
      { id: "m3", title: "Failed test", status: "failed", priority: "low" },
    ],
    tasks: [
      { id: "t1", mission_id: "m1", agent_id: "a1", title: "Build API", status: "executing" },
      { id: "t2", mission_id: "m1", agent_id: "a2", title: "Review API", status: "queued" },
    ],
    agents: [
      { id: "a1", agent_key: "builder", name: "Builder", role: "Implementation", status: "working" },
      { id: "a2", agent_key: "inspector", name: "Inspector", role: "Verification", status: "idle" },
    ],
    approvals: [{ id: "ap1", status: "pending", action_count: 2, mission_id: "m1" }],
    executions: [
      { id: "e1", task_id: "t1", status: "running" },
      { id: "e2", task_id: "t2", status: "failed" },
    ],
    verifications: [{ id: "v1", mission_id: "m2", status: "passed" }],
    events: [{ id: 1, event_type: "mission.created", source: "jarvis" }],
    opportunityCount: 4,
    memoryCount: 7,
  });

  assert.deepEqual(result.counts, {
    totalMissions: 3,
    activeMissions: 1,
    completedMissions: 1,
    failedMissions: 1,
    activeAgents: 1,
    totalAgents: 2,
    pendingApprovals: 1,
    failedExecutions: 1,
    verifiedMissions: 1,
    opportunities: 4,
    memories: 7,
    recentEvents: 1,
  });
  assert.equal(result.missions[0].task_count, 2);
  assert.deepEqual(result.missions[0].assigned_agents, ["Builder", "Inspector"]);
});

test("returns display-safe fields and never leaks payloads, memory text, or execution errors", () => {
  const result = buildCapitalCitySnapshot({
    missions: [{ id: "m1", title: "Safe title", status: "created", mission_payload: { secret: "mission-secret" } }],
    tasks: [{ id: "t1", mission_id: "m1", title: "Safe task", payload: { secret: "task-secret" } }],
    agents: [{ id: "a1", name: "Builder", role: "Builder", status: "idle", permission_scope: { secret: "scope-secret" } }],
    approvals: [{ id: "ap1", status: "pending", actions: [{ secret: "approval-secret" }] }],
    executions: [{ id: "e1", status: "failed", error: "execution-secret", output: { secret: "output-secret" } }],
    verifications: [],
    events: [{ id: 1, event_type: "safe.event", payload: { secret: "event-secret" } }],
    memories: [{ content: "private-memory-secret" }],
  });

  const serialized = JSON.stringify(result);
  for (const secret of ["mission-secret", "task-secret", "scope-secret", "approval-secret", "execution-secret", "output-secret", "event-secret", "private-memory-secret"]) {
    assert.equal(serialized.includes(secret), false, secret + " must not be returned");
  }
  assert.equal(result.executions[0].has_error, true);
  assert.equal(result.counts.memories, 1);
});


test("does not count planned or blocked missions as active work", () => {
  const result = buildCapitalCitySnapshot({
    missions: [
      { id: "m1", status: "planned" },
      { id: "m2", status: "blocked" },
      { id: "m3", status: "executing" },
    ],
  });
  assert.equal(result.counts.activeMissions, 1);
});
