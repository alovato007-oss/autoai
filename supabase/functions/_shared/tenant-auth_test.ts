import { assertEquals } from "jsr:@std/assert@1";
import { authenticateTenant } from "./tenant-auth.ts";

Deno.test("rejects a missing bearer token", async () => {
  const result = await authenticateTenant(new Request("https://example.test"), {
    getUser: async () => ({ id: "user-a" }),
    getOrganizationId: async () => "org-a",
  });
  assertEquals(result, { ok: false, status: 401, error: "Authentication required" });
});

Deno.test("rejects invalid bearer tokens without resolving an organization", async () => {
  let organizationLookups = 0;
  const result = await authenticateTenant(
    new Request("https://example.test", { headers: { authorization: "Bearer bad-token" } }),
    {
      getUser: async () => null,
      getOrganizationId: async () => { organizationLookups += 1; return "org-a"; },
    },
  );
  assertEquals(result, { ok: false, status: 401, error: "Invalid authentication token" });
  assertEquals(organizationLookups, 0);
});

Deno.test("derives tenant from the database user record, not caller-supplied organization claims", async () => {
  const result = await authenticateTenant(
    new Request("https://example.test", {
      headers: {
        authorization: "Bearer valid-token",
        "x-organization-id": "org-victim",
      },
    }),
    {
      getUser: async (token) => token === "valid-token" ? ({ id: "user-a" }) : null,
      getOrganizationId: async (userId) => userId === "user-a" ? "org-a" : null,
    },
  );
  assertEquals(result, { ok: true, userId: "user-a", organizationId: "org-a" });
});

Deno.test("rejects authenticated users without a database organization", async () => {
  const result = await authenticateTenant(
    new Request("https://example.test", { headers: { authorization: "Bearer valid-token" } }),
    {
      getUser: async () => ({ id: "user-a" }),
      getOrganizationId: async () => null,
    },
  );
  assertEquals(result, { ok: false, status: 403, error: "Organization membership required" });
});

Deno.test("rejects malformed authorization schemes", async () => {
  const result = await authenticateTenant(
    new Request("https://example.test", { headers: { authorization: "Basic abc" } }),
    {
      getUser: async () => ({ id: "user-a" }),
      getOrganizationId: async () => "org-a",
    },
  );
  assertEquals(result, { ok: false, status: 401, error: "Authentication required" });
});
