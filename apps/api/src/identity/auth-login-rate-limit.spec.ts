import test from "node:test";
import assert from "node:assert/strict";
import { HttpException, UnauthorizedException } from "@nestjs/common";
import { AuthService } from "./auth.service";
import { hashPassword } from "./credential-security";

const isRateLimited = (error: unknown) => error instanceof HttpException && error.getStatus() === 429;

function harness() {
  const buckets = new Map<string, number>();
  const key = (hash: string, windowStart: Date) => `${hash}:${windowStart.toISOString()}`;
  const prisma: any = {
    user: { findUnique: async () => null },
    mfaCredential: { findUnique: async () => null },
    authSession: { create: async () => ({ id: "session-1" }) },
    $queryRawUnsafe: async (query: string, hash: string, windowStart: Date) => {
      const bucketKey = key(hash, windowStart);
      if (query.includes("SELECT \"attempt_count\"")) {
        const count = buckets.get(bucketKey) ?? 0;
        return count ? [{ attempt_count: count }] : [];
      }
      const count = (buckets.get(bucketKey) ?? 0) + 1;
      buckets.set(bucketKey, count);
      return [{ attempt_count: count }];
    },
    $executeRawUnsafe: async (_query: string, hash: string, windowStart: Date) => {
      buckets.delete(key(hash, windowStart));
      return 1;
    },
  };
  const audit: any = { recordForUserOrganizations: async () => undefined };
  return {
    service: new AuthService(prisma, audit),
    prisma,
    buckets,
    key,
  };
}

test("login throttles repeated failed attempts for one account across different IPs", async () => {
  const h = harness();
  for (let i = 0; i < 10; i += 1) {
    await assert.rejects(
      () => h.service.login({
        email: "victim@example.invalid",
        password: "incorrect-password",
        ipAddress: `198.51.100.${i + 1}`,
      }),
      UnauthorizedException,
    );
  }
  await assert.rejects(
    () => h.service.login({
      email: "victim@example.invalid",
      password: "incorrect-password",
      ipAddress: "203.0.113.99",
    }),
    isRateLimited,
  );
});

test("login throttles high request volume from one IP across distinct accounts", async () => {
  const h = harness();
  for (let i = 0; i < 120; i += 1) {
    await assert.rejects(
      () => h.service.login({
        email: `user${i}@example.invalid`,
        password: "incorrect-password",
        ipAddress: "198.51.100.200",
      }),
      UnauthorizedException,
    );
  }
  await assert.rejects(
    () => h.service.login({
      email: "another@example.invalid",
      password: "incorrect-password",
      ipAddress: "198.51.100.200",
    }),
    isRateLimited,
  );
});

test("successful login clears the account failure counter for the current window", async () => {
  const h = harness();
  const password = "correct horse battery staple";
  const passwordHash = await hashPassword(password);
  h.prisma.user.findUnique = async () => ({
    id: "user-1",
    passwordHash,
    status: "ACTIVE",
  });

  await assert.rejects(
    () => h.service.login({
      email: "person@example.invalid",
      password: "incorrect-password",
      ipAddress: "198.51.100.201",
    }),
    UnauthorizedException,
  );
  const accountHash = (h.service as any).loginBucketHash("account", "person@example.invalid");
  const windowStart = (h.service as any).loginWindowStart();
  assert.equal(h.buckets.get(h.key(accountHash, windowStart)), 1);

  const result = await h.service.login({
    email: "person@example.invalid",
    password,
    ipAddress: "198.51.100.201",
  });
  assert.equal(result.tokenType, "Bearer");
  assert.equal(h.buckets.has(h.key(accountHash, windowStart)), false);
});
