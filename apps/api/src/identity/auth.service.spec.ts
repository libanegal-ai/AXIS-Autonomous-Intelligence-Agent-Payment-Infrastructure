import test from "node:test";
import assert from "node:assert/strict";
import { AuthService } from "./auth.service";
import {
  encryptMfaSecret,
  generateTotpSecret,
  hashOpaqueSecret,
  hashPassword,
} from "./credential-security";

function harness(recoveryCode: string) {
  const previousKey = process.env.MFA_ENCRYPTION_KEY;
  process.env.MFA_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64");
  const secret = generateTotpSecret();
  const credential = {
    id: "mfa-credential-1",
    userId: "user-1",
    encryptedSecret: encryptMfaSecret(secret),
    enabledAt: new Date(),
  };
  let recoveryCodeConsumed = false;
  let credentialDeleted = false;
  let sessionsRevoked = false;
  const prisma: any = {
    user: { findUnique: async () => ({ passwordHash: "" }) },
    mfaCredential: {
      findUnique: async () => credential,
      delete: async () => { credentialDeleted = true; return credential; },
    },
    mfaRecoveryCode: {
      updateMany: async ({ where }: any) => {
        if (recoveryCodeConsumed || where.codeHash !== hashOpaqueSecret(recoveryCode) || where.usedAt !== null) {
          return { count: 0 };
        }
        recoveryCodeConsumed = true;
        return { count: 1 };
      },
    },
    authSession: {
      updateMany: async () => { sessionsRevoked = true; return { count: 2 }; },
    },
    $transaction: async (operation: (tx: any) => Promise<unknown>) => operation({
      mfaRecoveryCode: prisma.mfaRecoveryCode,
      mfaCredential: prisma.mfaCredential,
      authSession: prisma.authSession,
    }),
  };
  const audit: any = { recordForUserOrganizations: async () => undefined };
  const service = new AuthService(prisma, audit);
  service.authenticate = async () => ({ id: "user-1", email: "user@example.invalid" });
  return {
    service,
    prisma,
    credential,
    setPasswordHash: (passwordHash: string) => { prisma.user.findUnique = async () => ({ passwordHash }); },
    state: () => ({ recoveryCodeConsumed, credentialDeleted, sessionsRevoked }),
    restoreEnv: () => {
      if (previousKey === undefined) delete process.env.MFA_ENCRYPTION_KEY;
      else process.env.MFA_ENCRYPTION_KEY = previousKey;
    },
  };
}

test("MFA disable accepts a valid unused recovery code with the current password and revokes sessions", async () => {
  const recoveryCode = "A1B2C3D4E5F60718293A4B5C6D7E8F90";
  const h = harness(recoveryCode);
  try {
    h.setPasswordHash(await hashPassword("correct horse battery staple"));
    const result = await h.service.disableMfa(
      "session-token", "correct horse battery staple", undefined, recoveryCode.toLowerCase(),
    );
    assert.deepEqual(result, { disabled: true });
    assert.deepEqual(h.state(), {
      recoveryCodeConsumed: true,
      credentialDeleted: true,
      sessionsRevoked: true,
    });
  } finally {
    h.restoreEnv();
  }
});

test("MFA disable rejects a recovery code that has already been consumed", async () => {
  const recoveryCode = "0123456789ABCDEF0123456789ABCDEF";
  const h = harness(recoveryCode);
  try {
    h.setPasswordHash(await hashPassword("correct horse battery staple"));
    await h.service.disableMfa("session-token", "correct horse battery staple", undefined, recoveryCode);
    await assert.rejects(
      () => h.service.disableMfa("session-token", "correct horse battery staple", undefined, recoveryCode),
      /Reauthentication failed/u,
    );
    assert.deepEqual(h.state(), {
      recoveryCodeConsumed: true,
      credentialDeleted: true,
      sessionsRevoked: true,
    });
  } finally {
    h.restoreEnv();
  }
});

test("MFA disable rejects requests that omit both factors or provide both factors", async () => {
  const recoveryCode = "ABCDEF0123456789ABCDEF0123456789";
  const h = harness(recoveryCode);
  try {
    h.setPasswordHash(await hashPassword("correct horse battery staple"));
    await assert.rejects(
      () => h.service.disableMfa("session-token", "correct horse battery staple"),
      /Reauthentication failed/u,
    );
    await assert.rejects(
      () => h.service.disableMfa("session-token", "correct horse battery staple", "123456", recoveryCode),
      /Reauthentication failed/u,
    );
    assert.deepEqual(h.state(), {
      recoveryCodeConsumed: false,
      credentialDeleted: false,
      sessionsRevoked: false,
    });
  } finally {
    h.restoreEnv();
  }
});
