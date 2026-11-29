export type HermesReceipt = {
  taskId: string;
  missionId: string;
  hermesRunId: string;
  nonce: string;
  status: "succeeded" | "failed";
  result?: unknown;
  error?: string;
  evidence?: Record<string, unknown>;
  startedAt: string;
  completedAt: string;
};

export type ReceiptParseResult =
  | { ok: true; receipt: HermesReceipt }
  | { ok: false; error: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isIdentifier = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= 200;

const isTimestamp = (value: unknown): value is string =>
  typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) &&
  !Number.isNaN(Date.parse(value));

export function parseHermesReceipt(rawBody: string): ReceiptParseResult {
  let value: unknown;
  try {
    value = JSON.parse(rawBody);
  } catch {
    return { ok: false, error: "Invalid JSON receipt" };
  }
  if (!isRecord(value)) {
    return { ok: false, error: "Receipt must be a JSON object" };
  }

  if (
    !isIdentifier(value.taskId) ||
    !isIdentifier(value.missionId) ||
    !isIdentifier(value.hermesRunId) ||
    !isIdentifier(value.nonce) ||
    (value.status !== "succeeded" && value.status !== "failed") ||
    !isTimestamp(value.startedAt) ||
    !isTimestamp(value.completedAt)
  ) {
    return { ok: false, error: "Receipt is missing required execution or mission-binding fields" };
  }
  if (Date.parse(value.completedAt) < Date.parse(value.startedAt)) {
    return { ok: false, error: "Receipt completion precedes execution start" };
  }
  if (value.evidence !== undefined && !isRecord(value.evidence)) {
    return { ok: false, error: "Receipt evidence must be a JSON object" };
  }
  if (value.error !== undefined && typeof value.error !== "string") {
    return { ok: false, error: "Receipt error must be a string" };
  }

  return {
    ok: true,
    receipt: {
      taskId: value.taskId,
      missionId: value.missionId,
      hermesRunId: value.hermesRunId,
      nonce: value.nonce,
      status: value.status,
      result: value.result,
      error: value.error as string | undefined,
      evidence: value.evidence as Record<string, unknown> | undefined,
      startedAt: value.startedAt,
      completedAt: value.completedAt,
    },
  };
}
