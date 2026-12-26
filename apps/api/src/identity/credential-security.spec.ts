import { strict as assert } from "node:assert";
import { test } from "node:test";
import { createOpaqueSecret, hashOpaqueSecret, hashPassword, verifyPassword, verifyTotp } from "./credential-security";

test("password hashes verify only the original password", async () => {
  const password = "AION-X-Strong-Passphrase-2026";
  const encoded = await hashPassword(password);
  assert.equal(await verifyPassword(password, encoded), true);
  assert.equal(await verifyPassword("incorrect-password", encoded), false);
});

test("password policy rejects short passwords", async () => {
  await assert.rejects(() => hashPassword("short"));
});

test("opaque secrets are random and stored as one-way hashes", () => {
  const secret = createOpaqueSecret();
  assert.ok(secret.length >= 40);
  assert.notEqual(hashOpaqueSecret(secret), secret);
  assert.equal(hashOpaqueSecret(secret), hashOpaqueSecret(secret));
});

test("TOTP verifier accepts RFC 6238 SHA-1 vector at 59 seconds", () => {
  const secret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
  assert.equal(verifyTotp(secret, "287082", 59_000), true);
  assert.equal(verifyTotp(secret, "000000", 59_000), false);
});
