import test from "node:test";
import assert from "node:assert/strict";
import { getIntegrationStatus } from "./integration-status.mjs";

test("reports Supabase connected when the publishable key used by the client is configured", () => {
  assert.deepEqual(
    getIntegrationStatus({
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example",
      OPENAI_API_KEY: "sk-example",
    }),
    { openai: true, supabase: true }
  );
});

test("reports missing integrations without exposing secret values", () => {
  assert.deepEqual(
    getIntegrationStatus({
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "legacy-key-only",
    }),
    { openai: false, supabase: false }
  );
});
