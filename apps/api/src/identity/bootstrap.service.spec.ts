import assert from "node:assert/strict";
import test from "node:test";
import { ConflictException, NotFoundException, UnauthorizedException } from "@nestjs/common";
import { verifyPassword } from "./credential-security";
import { BootstrapService } from "./bootstrap.service";
import { AuthRateLimiter } from "./auth-rate-limiter";

const SECRET = "bootstrap-secret-".padEnd(48, "x");

function harness(counts = { users: 0, organizations: 0 }) {
  let storedPasswordHash = "";
  let membershipCreated = false;
  let auditRecorded = false;
  const tx = {
    user: {
      count: async () => counts.users,
      create: async ({ data }: { data: { email: string; passwordHash: string } }) => {
        storedPasswordHash = data.passwordHash;
        return { id: "11111111-1111-4111-8111-111111111111", email: data.email };
      },
    },
    organization: {
      count: async () => counts.organizations,
      create: async ({ data }: { data: { name: string; slug: string } }) => ({
        id: "22222222-2222-4222-8222-222222222222", ...data,
      }),
    },
    membership: {
      create: async () => { membershipCreated = true; return {}; },
    },
  };
  const prisma = { $transaction: async (callback: (client: unknown) => unknown) => callback(tx) };
  const audit = { recordInTransaction: async () => { auditRecorded = true; } };
  const service = new BootstrapService(prisma as never, audit as never, new AuthRateLimiter({ $queryRaw: async () => [{ requestCount: 1 }] } as never));
  return {
    service,
    passwordHash: () => storedPasswordHash,
    membershipCreated: () => membershipCreated,
    auditRecorded: () => auditRecorded,
  };
}

test("first owner bootstrap creates exactly one active owner workspace and audit event", async () => {
  const previous = process.env.AION_X_BOOTSTRAP_SECRET;
  process.env.AION_X_BOOTSTRAP_SECRET = SECRET;
  try {
    const h = harness();
    const result = await h.service.bootstrapOwner(SECRET, {
      email: " OWNER@EXAMPLE.COM ",
      password: "a-long-demo-password-123",
      organizationName: "AION X Demo",
      organizationSlug: "aion-x-demo",
    }, "127.0.0.1", "test-agent");
    assert.equal(result.success, true);
    assert.equal(result.owner.email, "owner@example.com");
    assert.equal(result.organization.slug, "aion-x-demo");
    assert.equal(await verifyPassword("a-long-demo-password-123", h.passwordHash()), true);
    assert.equal(h.membershipCreated(), true);
    assert.equal(h.auditRecorded(), true);
  } finally {
    if (previous === undefined) delete process.env.AION_X_BOOTSTRAP_SECRET;
    else process.env.AION_X_BOOTSTRAP_SECRET = previous;
  }
});

test("bootstrap is disabled when no sufficiently long server secret is configured", async () => {
  const previous = process.env.AION_X_BOOTSTRAP_SECRET;
  delete process.env.AION_X_BOOTSTRAP_SECRET;
  try {
    const h = harness();
    await assert.rejects(() => h.service.bootstrapOwner(SECRET, {
      email: "owner@example.com", password: "a-long-demo-password-123",
      organizationName: "AION X", organizationSlug: "aion-x",
    }), NotFoundException);
  } finally {
    if (previous !== undefined) process.env.AION_X_BOOTSTRAP_SECRET = previous;
  }
});

test("bootstrap rejects incorrect secret and never writes", async () => {
  const previous = process.env.AION_X_BOOTSTRAP_SECRET;
  process.env.AION_X_BOOTSTRAP_SECRET = SECRET;
  try {
    const h = harness();
    await assert.rejects(() => h.service.bootstrapOwner("wrong-secret", {
      email: "owner@example.com", password: "a-long-demo-password-123",
      organizationName: "AION X", organizationSlug: "aion-x",
    }), UnauthorizedException);
    assert.equal(h.passwordHash(), "");
    assert.equal(h.membershipCreated(), false);
    assert.equal(h.auditRecorded(), false);
  } finally {
    if (previous === undefined) delete process.env.AION_X_BOOTSTRAP_SECRET;
    else process.env.AION_X_BOOTSTRAP_SECRET = previous;
  }
});

test("bootstrap is permanently closed once any user or organization exists", async () => {
  const previous = process.env.AION_X_BOOTSTRAP_SECRET;
  process.env.AION_X_BOOTSTRAP_SECRET = SECRET;
  try {
    for (const counts of [{ users: 1, organizations: 1 }, { users: 0, organizations: 1 }, { users: 1, organizations: 0 }]) {
      const h = harness(counts);
      await assert.rejects(() => h.service.bootstrapOwner(SECRET, {
        email: "owner@example.com", password: "a-long-demo-password-123",
        organizationName: "AION X", organizationSlug: "aion-x",
      }), ConflictException);
    }
  } finally {
    if (previous === undefined) delete process.env.AION_X_BOOTSTRAP_SECRET;
    else process.env.AION_X_BOOTSTRAP_SECRET = previous;
  }
});

test("bootstrap validates owner email, organization slug and password", async () => {
  const previous = process.env.AION_X_BOOTSTRAP_SECRET;
  process.env.AION_X_BOOTSTRAP_SECRET = SECRET;
  try {
    const h = harness();
    const base = { email: "owner@example.com", password: "a-long-demo-password-123", organizationName: "AION X", organizationSlug: "aion-x" };
    await assert.rejects(() => h.service.bootstrapOwner(SECRET, { ...base, email: "bad-email" }), ConflictException);
    await assert.rejects(() => h.service.bootstrapOwner(SECRET, { ...base, organizationSlug: "Bad Slug" }), ConflictException);
    await assert.rejects(() => h.service.bootstrapOwner(SECRET, { ...base, password: "short" }), ConflictException);
  } finally {
    if (previous === undefined) delete process.env.AION_X_BOOTSTRAP_SECRET;
    else process.env.AION_X_BOOTSTRAP_SECRET = previous;
  }
});
