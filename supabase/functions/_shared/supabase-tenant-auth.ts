import type { TenantAuthDependencies } from "./tenant-auth.ts";

type TenantDatabase = {
  auth: {
    getUser: (accessToken: string) => Promise<{
      data: { user: { id: string } | null };
      error: { status?: number } | null;
    }>;
  };
  from: (table: string) => any;
};

/** Build tenant-auth dependencies backed by Supabase Auth and public.users. */
export function createSupabaseTenantAuthDependencies(
  db: TenantDatabase,
): TenantAuthDependencies {
  return {
    getUser: async (accessToken) => {
      const { data, error } = await db.auth.getUser(accessToken);
      if (error) {
        if (error.status === 401 || error.status === 403) return null;
        throw error;
      }
      return data.user ? { id: data.user.id } : null;
    },
    getOrganizationId: async (userId) => {
      const { data, error } = await db
        .from("users")
        .select("organization_id")
        .eq("id", userId)
        .maybeSingle();
      if (error) throw error;
      return data?.organization_id ?? null;
    },
  };
}
