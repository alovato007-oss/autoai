import { assertEquals } from "jsr:@std/assert@1";
import { verifyHmacSha256 } from "./verify-hmac.ts";

async function signatureFor(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message)),
  );
  return "sha256=" + [...signature].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

Deno.test("accepts a matching HMAC receipt signature", async () => {
  const secret = "local-test-secret";
  const body = JSON.stringify({ taskId: "task-1", status: "succeeded" });
  const signature = await signatureFor(secret, body);
  assertEquals(await verifyHmacSha256(secret, body, signature), true);
});

Deno.test("rejects a signature for a modified request body", async () => {
  const secret = "local-test-secret";
  const signature = await signatureFor(secret, '{"taskId":"task-1"}');
  assertEquals(await verifyHmacSha256(secret, '{"taskId":"task-2"}', signature), false);
});

Deno.test("rejects missing, malformed, and wrong-secret signatures", async () => {
  assertEquals(await verifyHmacSha256("secret", "body", null), false);
  assertEquals(await verifyHmacSha256("secret", "body", "sha256=xyz"), false);
  const signature = await signatureFor("right-secret", "body");
  assertEquals(await verifyHmacSha256("wrong-secret", "body", signature), false);
});
