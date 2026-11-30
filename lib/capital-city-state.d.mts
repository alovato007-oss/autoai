type CapitalCityRow = Record<string, unknown>;

export function buildCapitalCitySnapshot(input?: {
  missions?: CapitalCityRow[];
  tasks?: CapitalCityRow[];
  agents?: CapitalCityRow[];
  approvals?: CapitalCityRow[];
  executions?: CapitalCityRow[];
  verifications?: CapitalCityRow[];
  events?: CapitalCityRow[];
  opportunityCount?: number;
  memoryCount?: number;
  memories?: CapitalCityRow[];
  systemState?: CapitalCityRow[];
  checkedAt?: string;
}): Record<string, unknown>;
