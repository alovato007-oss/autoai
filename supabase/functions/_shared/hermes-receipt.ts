export type HermesReceipt = {
  taskId: string;
  hermesRunId: string;
  nonce: string;
  status: "succeeded" | "failed";
  result?: unknown;
  error?: string;
  evidence?: Record<string, unknown>;
  startedAt?: string;
  completedAt: string;
};

export type ReceiptParseResult =
  | { ok: true; receipt: HermesReceipt }
  | { ok: false; error: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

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
    typeof value.taskId !== "string" || !value.taskId.trim() ||
    typeof value.hermesRunId !== "string" || !value.hermesRunId.trim() ||
    typeof value.nonce !== "string" || !value.nonce.trim() ||
    (value.status !== "succeeded" && value.status !== "failed") ||
    !isTimestamp(value.completedAt)
  ) {
    return { ok: false, error: "Receipt is missing required execution fields" };
  }
  if (value.startedAt !== undefined && !isTimestamp(value.startedAt)) {
    return { ok: false, error: "Receipt startedAt must be an RFC3339 timestamp" };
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
      hermesRunId: value.hermesRunId,
      nonce: value.nonce,
      status: value.status,
      result: value.result,
      error: value.error as string | undefined,
      evidence: value.evidence as Record<string, unknown> | undefined,
      startedAt: value.startedAt as string | undefined,
      completedAt: value.completedAt,
    },
  };
}
