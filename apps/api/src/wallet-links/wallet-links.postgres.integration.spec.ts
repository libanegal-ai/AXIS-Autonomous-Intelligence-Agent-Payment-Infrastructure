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
import { createOpaqueSecret, hashOpaqueSecret } from "../identity/credential-security";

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
  return request(app!.getHttpServer())
    .set("Authorization", "Bearer " + f.token)
    .set("X-Organization-Id", f.organizationId);
}

async function issueChallenge(f: Fixture, pair = Keypair.random()) {
  const response = await api(f).post("/v1/wallet-links/challenges")
    .send({ publicAddress: pair.publicKey(), network: NETWORK });
  assert.equal(response.status, 201, JSON.stringify(response.body));
  return { pair, mess...[truncated]  const f = await fixture();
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
    assert.equal(await prisma.connectedWallet.count({ where: { organizationId: f.organ...[truncated]