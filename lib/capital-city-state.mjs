const COMPLETED = new Set(["completed", "verified", "succeeded", "success"]);
const FAILED = new Set(["failed", "error", "cancelled", "canceled"]);
const ACTIVE = new Set(["active", "working", "running", "executing", "in_progress"]);
const ACTIVE_MISSION = new Set(["active", "working", "running", "executing", "in_progress", "started"]);
const PENDING_APPROVAL = new Set(["pending", "awaiting_approval", "requires_approval", "requested"]);

const statusOf = (value) => String(value ?? "unknown").trim().toLowerCase();
const safeDate = (value) => value ?? null;

export function buildCapitalCitySnapshot({
  missions = [],
  tasks = [],
  agents = [],
  approvals = [],
  executions = [],
  verifications = [],
  events = [],
  opportunityCount = 0,
  memoryCount,
  memories = [],
  systemState = [],
  checkedAt = new Date().toISOString(),
} = {}) {
  const agentById = new Map(agents.map((agent) => [agent.id, agent]));
  const tasksByMission = new Map();
  for (const task of tasks) {
    if (!task.mission_id) continue;
    const group = tasksByMission.get(task.mission_id) ?? [];
    group.push(task);
    tasksByMission.set(task.mission_id, group);
  }

  const verifiedMissionIds = new Set(
    verifications
      .filter((verification) => ["passed", "verified", "succeeded"].includes(statusOf(verification.status)))
      .map((verification) => verification.mission_id)
      .filter(Boolean),
  );

  const safeMissions = missions.map((mission) => {
    const missionTasks = tasksByMission.get(mission.id) ?? [];
    const assignedAgents = [...new Set(missionTasks
      .map((task) => agentById.get(task.agent_id)?.name)
      .filter(Boolean))];
    return {
      id: mission.id,
      title: mission.title ?? "Untitled mission",
      status: statusOf(mission.status),
      priority: mission.priority ?? "normal",
      created_at: safeDate(mission.created_at),
      updated_at: safeDate(mission.updated_at),
      completed_at: safeDate(mission.completed_at),
      verified_at: safeDate(mission.verified_at),
      task_count: missionTasks.length,
      assigned_agents: assignedAgents,
    };
  });

  const safeAgents = agents.map((agent) => ({
    id: agent.id,
    agent_key: agent.agent_key ?? null,
    name: agent.name ?? "Unnamed agent",
    role: agent.role ?? "Agent",
    status: statusOf(agent.status),
  }));

  const safeTasks = tasks.map((task) => ({
    id: task.id,
    mission_id: task.mission_id ?? null,
    agent_id: task.agent_id ?? null,
    title: task.title ?? "Untitled task",
    status: statusOf(task.status),
    created_at: safeDate(task.created_at),
    updated_at: safeDate(task.updated_at),
  }));

  const safeApprovals = approvals.map((approval) => ({
    id: approval.id,
    mission_id: approval.mission_id ?? null,
    status: statusOf(approval.status),
    action_count: Number(approval.action_count ?? 0),
    created_at: safeDate(approval.created_at),
    decided_at: safeDate(approval.decided_at),
  }));

  const safeExecutions = executions.map((execution) => ({
    id: execution.id,
    task_id: execution.task_id ?? null,
    status: statusOf(execution.status),
    started_at: safeDate(execution.started_at),
    completed_at: safeDate(execution.completed_at),
    has_error: Boolean(execution.error),
  }));

  const safeVerifications = verifications.map((verification) => ({
    id: verification.id,
    mission_id: verification.mission_id ?? null,
    execution_id: verification.execution_id ?? null,
    status: statusOf(verification.status),
    verified_at: safeDate(verification.verified_at),
  }));

  const safeEvents = events.map((event) => ({
    id: event.id,
    event_type: event.event_type ?? "event",
    source: event.source ?? "unknown",
    mission_id: event.mission_id ?? null,
    task_id: event.task_id ?? null,
    created_at: safeDate(event.created_at),
  }));

  const safeSystemState = systemState.map((item) => ({
    component: item.component ?? "unknown",
    state: statusOf(item.state),
    version: item.version ?? null,
    updated_at: safeDate(item.updated_at),
  }));

  const verifiedMissions = safeMissions.filter((mission) =>
    statusOf(mission.status) === "verified" || Boolean(mission.verified_at) || verifiedMissionIds.has(mission.id),
  ).length;
  const completedMissions = safeMissions.filter((mission) => COMPLETED.has(mission.status)).length;
  const failedMissions = safeMissions.filter((mission) => FAILED.has(mission.status)).length;
  const activeMissions = safeMissions.filter((mission) => ACTIVE_MISSION.has(mission.status)).length;
  const activeAgents = safeAgents.filter((agent) => ACTIVE.has(agent.status)).length;
  const pendingApprovals = safeApprovals.filter((approval) => PENDING_APPROVAL.has(approval.status)).length;
  const failedExecutions = safeExecutions.filter((execution) => FAILED.has(execution.status)).length;
  const totalMemories = Number.isFinite(memoryCount) ? memoryCount : memories.length;

  return {
    source: "supabase_live",
    checkedAt,
    counts: {
      totalMissions: safeMissions.length,
      activeMissions,
      completedMissions,
      failedMissions,
      activeAgents,
      totalAgents: safeAgents.length,
      pendingApprovals,
      failedExecutions,
      verifiedMissions,
      opportunities: Number(opportunityCount ?? 0),
      memories: totalMemories,
      recentEvents: safeEvents.length,
    },
    agents: safeAgents,
    missions: safeMissions,
    tasks: safeTasks,
    approvals: safeApprovals,
    executions: safeExecutions,
    verifications: safeVerifications,
    events: safeEvents,
    systemState: safeSystemState,
  };
}
