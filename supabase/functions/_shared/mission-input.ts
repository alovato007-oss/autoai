export type MissionInput = {
  missionKey?: string;
  title: string;
  objective: string;
  assetKey?: string;
  priority: "low" | "normal" | "high" | "critical";
  taskAction: string;
  agentKey: string;
  context: Record<string, unknown>;
};

export type MissionInputResult =
  | { ok: true; input: MissionInput }
  | { ok: false; error: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function optionalString(
  value: unknown,
  field: string,
  maxLength: number,
): { ok: true; value: string | undefined } | { ok: false; error: string } {
  if (value === undefined) return { ok: true, value: undefined };
  if (typeof value !== "string") {
    return { ok: false, error: `${field} must be a string` };
  }
  const normalized = value.trim();
  if (normalized.length > maxLength) {
    return { ok: false, error: `${field} exceeds ${maxLength} characters` };
  }
  return { ok: true, value: normalized || undefined };
}

export function parseMissionInput(value: unknown): MissionInputResult {
  if (!isRecord(value)) return { ok: false, error: "Request must be a JSON object" };

  if (typeof value.title !== "string" || typeof value.objective !== "string") {
    return { ok: false, error: "title and objective must be strings" };
  }
  const title = value.title.trim();
  const objective = value.objective.trim();
  if (!title || !objective) {
    return { ok: false, error: "title and objective are required" };
  }
  if (title.length > 160 || objective.length > 8000) {
    return { ok: false, error: "title or objective exceeds the allowed length" };
  }

  const priority = value.priority === undefined ? "normal" : value.priority;
  if (typeof priority !== "string" ||
      !["low", "normal", "high", "critical"].includes(priority)) {
    return { ok: false, error: "Invalid priority" };
  }

  const missionKey = optionalString(value.missionKey, "missionKey", 100);
  const assetKey = optionalString(value.assetKey, "assetKey", 160);
  const taskAction = optionalString(value.taskAction, "taskAction", 120);
  const agentKey = optionalString(value.agentKey, "agentKey", 120);
  if (!missionKey.ok) return missionKey;
  if (!assetKey.ok) return assetKey;
  if (!taskAction.ok) return taskAction;
  if (!agentKey.ok) return agentKey;

  const context = value.context === undefined ? {} : value.context;
  if (!isRecord(context)) {
    return { ok: false, error: "context must be a JSON object" };
  }

  return {
    ok: true,
    input: {
      missionKey: missionKey.value,
      title,
      objective,
      assetKey: assetKey.value,
      priority: priority as MissionInput["priority"],
      taskAction: taskAction.value || "execute_mission",
      agentKey: agentKey.value || "jarvis-default",
      context,
    },
  };
}
