import assert from "node:assert/strict";
import test from "node:test";
import { PrismaClient } from "@prisma/client";
import { Keypair } from "@stellar/stellar-sdk";
import { createHash } from "node:crypto";
import { AuditService } from "../identity/audit.service";
import { WalletLinksService } from "../identity/wallet-links.service";

const sign = (keypair: Keypair, message: string) =>
  Buffer.from((keypair as unknown as { signMessage(message: string): Uint8Array }).signMessage(message)).toString("base64");

test("PostgreSQL verifies SEP-53 wallet proof, consumes it once, revokes link and verifies audit chain", {
  skip: !process.env.DATABASE_URL,
}, async () => {
  const prisma = new PrismaClient();
  await prisma.$connect();
  try {
    const suffix = crypto.randomUUID();
    const organization = await prisma.organization.create({ data: { name: "Wallet link integration " + suffix, slug: "wallet-link-it-" + suffix } });
    const user = await prisma.user.create({ data: { email: "wallet-owner-" + suffix + "@aionx.invalid", passwordHash: "integration-test-only", status: "ACTIVE" } });
    const audit = new AuditService(prisma as never);
    const service = new WalletLinksService(prisma as never, audit);
    const owner = Keypair.random();
    const challenge = await service.createChallenge({ userId: user.id, organizationId: organization.id, address: owner.publicKey(), network: "stellar-testnet", label: "Integration wallet" });
    const persistedChallenge = await prisma.walletLinkChallenge.findUniqueOrThrow({
      where: { messageHash: createHash("sha256").update(challenge.message).digest("hex") },
    });
    assert.equal(persistedChallenge.consumedAt, null);
    assert.equal(persistedChallenge.address, owner.publicKey());
    const linked = await service.verifyChallenge({ userId: user.id, organizationId: organization.id, message: challenge.message, signature: sign(owner, challenge.message) });
    assert.equal(linked.status, "VERIFIED");
    assert.equal(linked.address, owner.publicKey());
    const consumed = await prisma.walletLinkChallenge.findUniqueOrThrow({ where: { id: challenge.challengeId } });
    assert.ok(consumed.consumedAt);
    const wallet = await prisma.connectedWallet.findUniqueOrThrow({ where: { network_address: { network: "stellar-testnet", address: owner.publicKey() } } });
    assert.equal(wallet.userId, user.id);
    assert.equal(wallet.organizationId, organization.id);
    await assert.rejects(() => service.verifyChallenge({ userId: user.id, organizationId: organization.id, message: challenge.message, signature: sign(owner, challenge.message) }));
    assert.equal((await service.list(user.id, organization.id)).length, 1);
    assert.deepEqual(await service.revoke(user.id, organization.id, wallet.id), { revoked: true });
    assert.equal((await service.list(user.id, organization.id)).length, 0);
    const chain = await audit.verify(organization.id);
    assert.equal(chain.verified, true);
    assert.equal(chain.checked, 3);
  } finally { await prisma.$disconnect(); }
});

test("PostgreSQL permits only one winner for concurrent verification of the same challenge", {
  skip: !process.env.DATABASE_URL,
}, async () => {
  const prisma = new PrismaClient();
  await prisma.$connect();
  try {
    const suffix = crypto.randomUUID();
    const organization = await prisma.organization.create({ data: { name: "Wallet race " + suffix, slug: "wallet-race-" + suffix } });
    const user = await prisma.user.create({ data: { email: "wallet-race-" + suffix + "@aionx.invalid", passwordHash: "integration-test-only", status: "ACTIVE" } });
    const audit = new AuditService(prisma as never);
    const service = new WalletLinksService(prisma as never, audit);
    const owner = Keypair.random();
    const challenge = await service.createChallenge({ userId: user.id, organizationId: organization.id, address: owner.publicKey(), network: "stellar-testnet" });
    const signature = sign(owner, challenge.message);
    const results = await Promise.allSettled(Array.from({ length: 2 }, () => service.verifyChallenge({ userId: user.id, organizationId: organization.id, message: challenge.message, signature })));
    assert.equal(results.filter((x) => x.status === "fulfilled").length, 1);
    assert.equal(results.filter((x) => x.status === "rejected").length, 1);
    assert.equal(await prisma.connectedWallet.count({ where: { organizationId: organization.id, userId: user.id } }), 1);
    const chain = await audit.verify(organization.id);
    assert.equal(chain.verified, true);
    assert.equal(chain.checked, 2);
  } finally { await prisma.$disconnect(); }
});

test("PostgreSQL rolls back challenge consumption and wallet creation when verification audit persistence fails", {
  skip: !process.env.DATABASE_URL,
}, async () => {
  const prisma = new PrismaClient();
  await prisma.$connect();
  try {
    const suffix = crypto.randomUUID();
    const organization = await prisma.organization.create({ data: { name: "Wallet audit rollback " + suffix, slug: "wallet-audit-rollback-" + suffix } });
    const user = await prisma.user.create({ data: { email: "wallet-audit-" + suffix + "@aionx.invalid", passwordHash: "integration-test-only", status: "ACTIVE" } });
    const audit = new AuditService(prisma as never);
    const service = new WalletLinksService(prisma as never, audit);
    const owner = Keypair.random();
    const challenge = await service.createChallenge({ userId: user.id, organizationId: organization.id, address: owner.publicKey(), network: "stellar-testnet" });
    const signature = sign(owner, challenge.message);
    await prisma.$executeRawUnsafe(`
      CREATE OR REPLACE FUNCTION aion_test_fail_wallet_link_verified() RETURNS trigger AS $$
      BEGIN
        IF NEW."action" = 'WALLET_LINK_VERIFIED' THEN
          RAISE EXCEPTION 'intentional wallet link audit failure';
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql
    `);
    await prisma.$executeRawUnsafe(`
      CREATE TRIGGER aion_test_fail_wallet_link_verified
      BEFORE INSERT ON "AuditEvent"
      FOR EACH ROW EXECUTE FUNCTION aion_test_fail_wallet_link_verified()
    `);
    try {
      await assert.rejects(() => service.verifyChallenge({ userId: user.id, organizationId: organization.id, message: challenge.message, signature }));
      const persisted = await prisma.walletLinkChallenge.findUniqueOrThrow({ where: { id: challenge.challengeId } });
      assert.equal(persisted.consumedAt, null);
      assert.equal(await prisma.connectedWallet.count({ where: { organizationId: organization.id } }), 0);
      assert.equal(await prisma.auditEvent.count({ where: { organizationId: organization.id } }), 1);
      const chain = await audit.verify(organization.id);
      assert.equal(chain.verified, true);
      assert.equal(chain.checked, 1);
    } finally {
      await prisma.$executeRawUnsafe('DROP TRIGGER IF EXISTS aion_test_fail_wallet_link_verified ON "AuditEvent"');
      await prisma.$executeRawUnsafe("DROP FUNCTION IF EXISTS aion_test_fail_wallet_link_verified()");
    }
  } finally { await prisma.$disconnect(); }
});
