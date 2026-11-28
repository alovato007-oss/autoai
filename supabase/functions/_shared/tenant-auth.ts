export type TenantAuthDependencies = {
  getUser: (accessToken: string) => Promise<{ id: string } | null>;
  getOrganizationId: (userId: string) => Promise<string | null>;
};

export type TenantAuthResult =
  | { ok: true; userId: string; organizationId: string }
  | { ok: false; status: 401 | 403 | 503; error: string };

/**
 * Authenticate a request and derive its tenant from the server-side user record.
 * Never use organization identifiers supplied in headers, body fields, or JWT claims.
 */
export async function authenticateTenant(
  request: Request,
  dependencies: TenantAuthDependencies,
): Promise<TenantAuthResult> {
  const authorization = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+([^\s]+)$/i.exec(authorization.trim());

  if (!match) {
    return { ok: false, status: 401, error: "Authentication required" };
  }

  let user: { id: string } | null;
  try {
    user = await dependencies.getUser(match[1]);
  } catch {
    return { ok: false, status: 503, error: "Authentication service unavailable" };
  }

  if (!user?.id) {
    return { ok: false, status: 401, error: "Invalid authentication token" };
  }

  let organizationId: string | null;
  try {
    organizationId = await dependencies.getOrganizationId(user.id);
  } catch {
    return { ok: false, status: 503, error: "Organization lookup unavailable" };
  }

  if (!organizationId) {
    return { ok: false, status: 403, error: "Organization membership required" };
  }

  return { ok: true, userId: user.id, organizationId };
}
