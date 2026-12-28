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
  assert.equal(verifyTotp(secret, "000000", 0), false);
  assert.equal(verifyTotp(secret, "000000", -1), false);
  assert.equal(verifyTotp(secret, "000000", Number.NaN), false);
  assert.equal(verifyTotp("JBSWY3DPEHPK3PXP!", "287082", 59_000), false);
  assert.equal(verifyTotp("JBSWY3DPEHPK3PXPAB", "287082", 59_000), false, "non-zero unused Base32 bits are rejected");
});


test("MFA secret encryption round-trips and rejects a modified ciphertext", async () => {
  const { encryptMfaSecret, decryptMfaSecret } = await import("./credential-security");
  process.env.MFA_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64");
  const secret = "JBSWY3DPEHPK3PXP";
  const encrypted = encryptMfaSecret(secret);
  assert.equal(decryptMfaSecret(encrypted), secret);
  const pieces = encrypted.split(".");
  const tamperedCiphertext = Buffer.from(pieces[2]!, "base64url");
  tamperedCiphertext[0] = tamperedCiphertext[0]! ^ 0x01;
  pieces[2] = tamperedCiphertext.toString("base64url");
  assert.throws(() => decryptMfaSecret(pieces.join(".")));
  assert.throws(() => decryptMfaSecret(`${encrypted}.unexpected`), /Invalid encrypted MFA secret/u);
  assert.throws(() => decryptMfaSecret("short.short.short"), /Invalid encrypted MFA secret/u);
});

test("TOTP secret generation and recovery codes use expected formats", async () => {
  const { generateTotpSecret, generateRecoveryCodes } = await import("./credential-security");
  const secret = generateTotpSecret();
  assert.match(secret, /^[A-Z2-7]{32}$/u);
  const codes = generateRecoveryCodes(10);
  assert.equal(codes.length, 10);
  assert.equal(new Set(codes).size, 10);
  assert.ok(codes.every((code) => /^[A-F0-9]{32}$/u.test(code)));
});
