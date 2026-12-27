import "reflect-metadata";
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { NestFactory } from "@nestjs/core";
import request from "supertest";
import { Keypair } from "@stellar/stellar-sdk";
import { AppModule } from "../app.module";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../identity/audit.service";
import { createOpaqueSecret, hashOpaqueSecret, hashPassword } from "../identity/credential-security";

const NETWORK = "stellar-testnet";
let app: Awaited<ReturnType<typeof NestFactory.create>> | undefined;
let prisma: PrismaService;
let audit: AuditService;

type Fixture = { organizationId: string; userId: string; token: string };

async function fixture(): Promise<Fixture> {
  const id = randomUUID();
  const organization = await prisma.organization.create({
    data: { name: "AION integration " + id, slug: "aion-it-" + id },
  });
  const user = await prisma.user.create({
    data: { email: id + "@aion-integration.invalid", passwordHash: "unused-test-hash", status: "ACTIVE" },
  });
  await prisma.membership.create({
    data: { organizationId: organization.id, userId: user.id, role: "OPERATOR" },
  });
  const token = createOpaqueSecret(32);
  await prisma.authSession.create({
    data: {
      userId: user.id,
      tokenHash: hashOpaqueSecret(token),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    },
  });
  return { organizationId: organization.id, userId: user.id, token };
}

function api(f: Fixture) {
  const server = app!.getHttpServer();
  const authorize = (testRequest: any) => testRequest
    .set("Authorization", "Bearer " + f.token)
    .set("X-Organization-Id", f.organizationId);
  return {
    post: (path: string) => authorize(request(server).post(path)),
    get: (path: string) => authorize(request(server).get(path)),
    delete: (path: string) => authorize(request(server).delete(path)),
  };
}

async function issueChallenge(f: Fixture, pair = Keypair.random()) {
  const response = await api(f).post("/v1/wallet-links/challenges")
    .send({ publicAddress: pair.publicKey(), network: NETWORK });
  assert.equal(response.status, 201, JSON.stringify(response.body));
  return { pair, message: response.body.message as string };
}

function signature(pair: Keypair, message: string): string {
  return Buffer.from((pair as any).signMessage(message)).toString("base64");
}

before(async () => {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required; use a disposable PostgreSQL database.");
  app = await NestFactory.create(AppModule, { logger: ["error", "warn"] });
  app.setGlobalPrefix("v1");
  await app.init();
  prisma = app.get(PrismaService);
  audit = app.get(AuditService);
  await prisma.$queryRaw`SELECT 1`;
});

after(async () => {
  if (app) await app.close();
});

test("real HTTP route persists challenge and verifies a SEP-53 wallet proof", async () => {
  const f = await fixture();
  const { pair, message } = await issueChallenge(f);
  const persisted = await prisma.walletLinkChallenge.findUnique({ where: { challengeHash: (await import("node:crypto")).createHash("sha256").update(message, "utf8").digest("hex") } });
  assert.ok(persisted);
  assert.equal(persisted.userId, f.userId);
  assert.equal(persisted.organizationId, f.organizationId);
  assert.equal(persisted.publicAddress, pair.publicKey());
  assert.equal(persisted.network, NETWORK);

  const verified = await api(f).post("/v1/wallet-links/verify")
    .send({ message, signature: signature(pair, message) });
  assert.equal(verified.status, 201, JSON.stringify(verified.body));
  assert.equal(verified.body.status, "VERIFIED");
  assert.equal(verified.body.publicAddress, pair.publicKey());
  assert.equal(await prisma.connectedWallet.count({ where: { organizationId: f.organizationId, userId: f.userId } }), 1);
  assert.equal((await prisma.walletLinkChallenge.findUnique({ where: { id: persisted.id } }))?.consumedAt === null, false);
});

test("wrong wallet signature is rejected and creates no linked wallet", async () => {
  const f = await fixture();
  const { pair, message } = await issueChallenge(f);
  const attacker = Keypair.random();
  const response = await api(f).post("/v1/wallet-links/verify")
    .send({ message, signature: signature(attacker, message) });
  assert.equal(response.status, 401);
  assert.equal(await prisma.connectedWallet.count({ where: { organizationId: f.organizationId } }), 0);
  assert.equal((await prisma.walletLinkChallenge.findFirst({ where: { organizationId: f.organizationId } }))?.consumedAt, null);
  assert.notEqual(pair.publicKey(), attacker.publicKey());
});

test("challenge replay is rejected and concurrent verification consumes it once", async () => {
  const f = await fixture();
  const { pair, message } = await issueChallenge(f);
  const proof = { message, signature: signature(pair, message) };
  const results = await Promise.all([
    api(f).post("/v1/wallet-links/verify").send(proof),
    api(f).post("/v1/wallet-links/verify").send(proof),
  ]);
  assert.equal(results.filter((result) => result.status === 201).length, 1, JSON.stringify(results.map((r) => r.body)));
  assert.equal(await prisma.connectedWallet.count({ where: { organizationId: f.organizationId, publicAddress: pair.publicKey() } }), 1);
  const replay = await api(f).post("/v1/wallet-links/verify").send(proof);
  assert.ok([401, 500].includes(replay.status), JSON.stringify(replay.body));
  const chain = await audit.verify(f.organizationId);
  assert.equal(chain.verified, true, JSON.stringify(chain));
});

test("expired challenge is rejected by the real database-backed endpoint", async () => {
  const f = await fixture();
  const { pair, message } = await issueChallenge(f);
  const hash = (await import("node:crypto")).createHash("sha256").update(message, "utf8").digest("hex");
  await prisma.walletLinkChallenge.update({ where: { challengeHash: hash }, data: { expiresAt: new Date(Date.now() - 1000) } });
  const response = await api(f).post("/v1/wallet-links/verify")
    .send({ message, signature: signature(pair, message) });
  assert.equal(response.status, 401);
  assert.equal(await prisma.connectedWallet.count({ where: { organizationId: f.organizationId } }), 0);
});

test("cross-organization access is rejected by the real authentication guard", async () => {
  const f = await fixture();
  const response = await request(app!.getHttpServer())
    .get("/v1/wallet-links")
    .set("Authorization", "Bearer " + f.token)
    .set("X-Organization-Id", randomUUID());
  assert.equal(response.status, 403);
});

test("PostgreSQL rate limit is enforced across HTTP challenge requests", async () => {
  const f = await fixture();
  const pair = Keypair.random();
  const statuses: number[] = [];
  for (let i = 0; i < 6; i += 1) {
    const response = await api(f).post("/v1/wallet-links/challenges")
      .send({ publicAddress: pair.publicKey(), network: NETWORK });
    statuses.push(response.status);
  }
  assert.deepEqual(statuses, [201, 201, 201, 201, 201, 429]);
});


async function installAuditFailure(action: "WALLET_LINK_VERIFIED" | "WALLET_LINK_REVOKED") {
  await prisma.$executeRawUnsafe(`
    CREATE OR REPLACE FUNCTION aion_test_fail_wallet_link_audit() RETURNS trigger AS $$
    BEGIN
      IF NEW."action" = '${action}' THEN
        RAISE EXCEPTION 'intentional integration-test audit failure';
      END IF;
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql
  `);
  await prisma.$executeRawUnsafe(`
    CREATE TRIGGER aion_test_fail_wallet_link_audit
    BEFORE INSERT ON "AuditEvent"
    FOR EACH ROW EXECUTE FUNCTION aion_test_fail_wallet_link_audit()
  `);
}

async function removeAuditFailure() {
  await prisma.$executeRawUnsafe('DROP TRIGGER IF EXISTS aion_test_fail_wallet_link_audit ON "AuditEvent"');
  await prisma.$executeRawUnsafe("DROP FUNCTION IF EXISTS aion_test_fail_wallet_link_audit()");
}

test("wallet verification and challenge consumption roll back together when audit persistence fails", async () => {
  const f = await fixture();
  const { pair, message } = await issueChallenge(f);
  await installAuditFailure("WALLET_LINK_VERIFIED");
  try {
    const response = await api(f).post("/v1/wallet-links/verify")
      .send({ message, signature: signature(pair, message) });
    assert.equal(response.status, 500);
    const hash = (await import("node:crypto")).createHash("sha256").update(message, "utf8").digest("hex");
    const challenge = await prisma.walletLinkChallenge.findUnique({ where: { challengeHash: hash } });
    assert.equal(challenge?.consumedAt, null);
    assert.equal(await prisma.connectedWallet.count({ where: { organizationId: f.organizationId } }), 0);
    assert.equal(await prisma.auditEvent.count({ where: { organizationId: f.organizationId, action: "WALLET_LINK_VERIFIED" } }), 0);
  } finally {
    await removeAuditFailure();
  }
});

test("wallet revocation and audit event roll back together when audit persistence fails", async () => {
  const f = await fixture();
  const { pair, message } = await issueChallenge(f);
  const verified = await api(f).post("/v1/wallet-links/verify")
    .send({ message, signature: signature(pair, message) });
  assert.equal(verified.status, 201, JSON.stringify(verified.body));
  const walletId = verified.body.id as string;
  await installAuditFailure("WALLET_LINK_REVOKED");
  try {
    const response = await api(f).delete("/v1/wallet-links/" + walletId);
    assert.equal(response.status, 500);
    const wallet = await prisma.connectedWallet.findUnique({ where: { id: walletId } });
    assert.equal(wallet?.status, "VERIFIED");
    assert.equal(wallet?.revokedAt, null);
    assert.equal(await prisma.auditEvent.count({ where: { organizationId: f.organizationId, action: "WALLET_LINK_REVOKED" } }), 0);
  } finally {
    await removeAuditFailure();
  }
});

test("concurrent wallet-link audit writes leave a verifiable hash chain", async () => {
  const f = await fixture();
  const pair = Keypair.random();
  const attempts = await Promise.all(Array.from({ length: 5 }, () =>
    api(f).post("/v1/wallet-links/challenges").send({ publicAddress: pair.publicKey(), network: NETWORK }),
  ));
  const successful = attempts.filter((response) => response.status === 201).length;
  assert.ok(successful >= 1, JSON.stringify(attempts.map((response) => response.status)));
  const chain = await audit.verify(f.organizationId);
  assert.equal(chain.verified, true, JSON.stringify({ chain, statuses: attempts.map((response) => response.status) }));
  assert.equal(await prisma.auditEvent.count({ where: { organizationId: f.organizationId } }), successful);
});

test("challenge and audit event roll back together when audit persistence fails", async () => {
  const f = await fixture();
  await prisma.$executeRawUnsafe(`
    CREATE OR REPLACE FUNCTION aion_test_fail_wallet_link_audit() RETURNS trigger AS $$
    BEGIN
      IF NEW."action" = 'WALLET_LINK_CHALLENGE_CREATED' THEN
        RAISE EXCEPTION 'intentional integration-test audit failure';
      END IF;
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql
  `);
  await prisma.$executeRawUnsafe(`
    CREATE TRIGGER aion_test_fail_wallet_link_audit
    BEFORE INSERT ON "AuditEvent"
    FOR EACH ROW EXECUTE FUNCTION aion_test_fail_wallet_link_audit()
  `);
  try {
    const pair = Keypair.random();
    const response = await api(f).post("/v1/wallet-links/challenges")
      .send({ publicAddress: pair.publicKey(), network: NETWORK });
    assert.equal(response.status, 500);
    assert.equal(await prisma.walletLinkChallenge.count({ where: { organizationId: f.organizationId } }), 0);
    assert.equal(await prisma.auditEvent.count({ where: { organizationId: f.organizationId } }), 0);
    const head = await prisma.auditChainHead.findUnique({ where: { organizationId: f.organizationId } });
    assert.equal(head, null);
  } finally {
    await prisma.$executeRawUnsafe('DROP TRIGGER IF EXISTS aion_test_fail_wallet_link_audit ON "AuditEvent"');
    await prisma.$executeRawUnsafe("DROP FUNCTION IF EXISTS aion_test_fail_wallet_link_audit()");
  }
});


test("login endpoint enforces account failure throttling with PostgreSQL persistence", async () => {
  const id = randomUUID();
  const email = `login-throttle-${id}@aion-integration.invalid`;
  const passwordHash = await hashPassword("correct horse battery staple");
  const user = await prisma.user.create({
    data: { email, passwordHash, status: "ACTIVE" },
  });

  try {
    const statuses: number[] = [];
    for (let i = 0; i < 10; i += 1) {
      const response = await request(app!.getHttpServer())
        .post("/v1/auth/login")
        .send({ email, password: "incorrect password attempt" });
      statuses.push(response.status);
    }
    assert.deepEqual(statuses, Array(10).fill(401));

    const throttled = await request(app!.getHttpServer())
      .post("/v1/auth/login")
      .send({ email, password: "incorrect password attempt" });
    assert.equal(throttled.status, 429, JSON.stringify(throttled.body));

    const bucketHash = (await import("node:crypto")).createHash("sha256")
      .update(`aion-x-login:account:${email}`, "utf8").digest("hex");
    const rows = await prisma.$queryRaw<Array<{ attempt_count: number }>>`
      SELECT "attempt_count" FROM "auth_login_rate_limits"
      WHERE "bucket_hash" = ${bucketHash}
      ORDER BY "window_start" DESC LIMIT 1
    `;
    assert.equal(Number(rows[0]?.attempt_count), 10);
  } finally {
    await prisma.authLoginRateLimit.deleteMany({
      where: { bucketHash: (await import("node:crypto")).createHash("sha256")
        .update(`aion-x-login:account:${email}`, "utf8").digest("hex") },
    });
    await prisma.user.delete({ where: { id: user.id } });
  }
});


test("HTTP challenge endpoint rejects malformed address payloads without persistence", async () => {
  const f = await fixture();
  const response = await api(f).post("/v1/wallet-links/challenges")
    .send({ publicAddress: 42, network: NETWORK });
  assert.equal(response.status, 400, JSON.stringify(response.body));
  assert.equal(await prisma.walletLinkChallenge.count({ where: { organizationId: f.organizationId } }), 0);
});

test("HTTP challenge endpoint rejects non-Testnet networks without persistence", async () => {
  const f = await fixture();
  const pair = Keypair.random();
  const response = await api(f).post("/v1/wallet-links/challenges")
    .send({ publicAddress: pair.publicKey(), network: "stellar:pubnet" });
  assert.equal(response.status, 400, JSON.stringify(response.body));
  assert.equal(await prisma.walletLinkChallenge.count({ where: { organizationId: f.organizationId } }), 0);
});

test("HTTP verification endpoint rejects malformed proof payloads", async () => {
  const f = await fixture();
  const response = await api(f).post("/v1/wallet-links/verify")
    .send({ message: 7, signature: null });
  assert.equal(response.status, 400, JSON.stringify(response.body));
  assert.equal(await prisma.connectedWallet.count({ where: { organizationId: f.organizationId } }), 0);
});

test("HTTP verification rejects a valid signature over a forged wallet address", async () => {
  const f = await fixture();
  const { pair, message } = await issueChallenge(f);
  const attacker = Keypair.random();
  const forgedMessage = message.replace(pair.publicKey(), attacker.publicKey());
  const response = await api(f).post("/v1/wallet-links/verify")
    .send({ message: forgedMessage, signature: signature(attacker, forgedMessage) });
  assert.equal(response.status, 401, JSON.stringify(response.body));
  assert.equal(await prisma.connectedWallet.count({ where: { organizationId: f.organizationId } }), 0);
  assert.equal((await prisma.walletLinkChallenge.findFirst({ where: { organizationId: f.organizationId } }))?.consumedAt, null);
});

test("HTTP verification rejects a challenge presented by a different authenticated user", async () => {
  const owner = await fixture();
  const otherUser = await fixture();
  const { pair, message } = await issueChallenge(owner);
  const response = await api(otherUser).post("/v1/wallet-links/verify")
    .send({ message, signature: signature(pair, message) });
  assert.equal(response.status, 401, JSON.stringify(response.body));
  assert.equal(await prisma.connectedWallet.count({ where: { userId: otherUser.userId } }), 0);
});
