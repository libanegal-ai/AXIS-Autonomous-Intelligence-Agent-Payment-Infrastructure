import test from "node:test";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { Keypair } from "@stellar/stellar-sdk";
import { WalletLinksService } from "./wallet-links.service";

function harness() {
  const prisma: any = {
    walletLinkChallenge: { create: async () => ({}) },
    connectedWallet: {
      create: async ({ data }: any) => ({ id: "wallet-1", ...data }),
      findMany: async () => [],
      updateMany: async () => ({ count: 1 }),
    },
    $transaction: async (callback: (tx: any) => unknown) => callback({
      walletLinkChallenge: { updateMany: async () => ({ count: 1 }) },
      connectedWallet: { create: async ({ data }: any) => ({ id: "wallet-1", ...data }) },
    }),
  };
  const audit: any = { record: async () => undefined };
  return { service: new WalletLinksService(prisma, audit), prisma };
}

test("creates a short-lived challenge bound to the authenticated organization and address", async () => {
  const { service, prisma } = harness();
  let saved: any;
  prisma.walletLinkChallenge.create = async ({ data }: any) => { saved = data; };
  const pair = Keypair.random();
  const result = await service.createChallenge({
    userId: "user-1", organizationId: "org-1",
    publicAddress: pair.publicKey(), network: "stellar-testnet",
  });
  assert.match(result.message, /AION X WALLET LINK PROOF/u);
  assert.match(result.message, /Organization: org-1/u);
  assert.equal(saved.userId, "user-1");
  assert.equal(saved.organizationId, "org-1");
  assert.equal(saved.publicAddress, pair.publicKey());
  assert.ok(saved.expiresAt.getTime() > Date.now());
});

test("verifies a valid Stellar Ed25519 signature and consumes the challenge", async () => {
  const { service } = harness();
  const pair = Keypair.random();
  const challenge = await service.createChallenge({
    userId: "user-1", organizationId: "org-1",
    publicAddress: pair.publicKey(), network: "stellar-testnet",
  });
  const signature = (pair as any).sign(createHash("sha256").update("Stellar Signed Message:\\n").update(challenge.message).digest()).toString("base64");
  const result = await service.verifyChallenge({
    userId: "user-1", organizationId: "org-1",
    message: challenge.message, signature,
  });
  assert.equal(result.status, "VERIFIED");
  assert.equal(result.publicAddress, pair.publicKey());
});

test("rejects a signature from a different Stellar wallet", async () => {
  const { service } = harness();
  const owner = Keypair.random();
  const attacker = Keypair.random();
  const challenge = await service.createChallenge({
    userId: "user-1", organizationId: "org-1",
    publicAddress: owner.publicKey(), network: "stellar-testnet",
  });
  const signature = (attacker as any).sign(createHash("sha256").update("Stellar Signed Message:\\n").update(challenge.message).digest()).toString("base64");
  await assert.rejects(() => service.verifyChallenge({
    userId: "user-1", organizationId: "org-1",
    message: challenge.message, signature,
  }));
});

test("rejects a challenge replay after atomic consumption", async () => {
  const { service } = harness();
  const pair = Keypair.random();
  const challenge = await service.createChallenge({
    userId: "user-1", organizationId: "org-1",
    publicAddress: pair.publicKey(), network: "stellar-testnet",
  });
  const signature = (pair as any).sign(createHash("sha256").update("Stellar Signed Message:\\n").update(challenge.message).digest()).toString("base64");
  await service.verifyChallenge({ userId: "user-1", organizationId: "org-1", message: challenge.message, signature });
  await assert.rejects(() => service.verifyChallenge({
    userId: "user-1", organizationId: "org-1", message: challenge.message, signature,
  }));
});

test("rejects a challenge submitted by a different authenticated user", async () => {
  const { service } = harness();
  const pair = Keypair.random();
  const challenge = await service.createChallenge({
    userId: "user-1", organizationId: "org-1",
    publicAddress: pair.publicKey(), network: "stellar-testnet",
  });
  const signature = (pair as any).sign(createHash("sha256").update("Stellar Signed Message:\\n").update(challenge.message).digest()).toString("base64");
  await assert.rejects(() => service.verifyChallenge({
    userId: "user-2", organizationId: "org-1", message: challenge.message, signature,
  }));
});
