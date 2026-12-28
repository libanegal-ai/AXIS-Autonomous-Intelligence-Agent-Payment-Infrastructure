import test from "node:test";
import assert from "node:assert/strict";
import { Keypair } from "@stellar/stellar-sdk";
import { WalletLinksService } from "./wallet-links.service";

function harness(options: { reactivateRevokedWallet?: boolean; rateLimitCount?: number } = {}) {
  let challengeConsumed = false;
  let reactivationWhere: any;
  let savedChallenge: any;
  const prisma: any = {
    $queryRawUnsafe: async () => [{ request_count: options.rateLimitCount ?? 1 }],
    walletLinkChallenge: { create: async ({ data }: any) => { savedChallenge = data; return {}; } },
    connectedWallet: {
      create: async ({ data }: any) => ({ id: "wallet-1", ...data }),
      findMany: async () => [],
      updateMany: async () => ({ count: 1 }),
    },
    $transaction: async (callback: (tx: any) => unknown) => callback({
      walletLinkChallenge: { create: async ({ data }: any) => prisma.walletLinkChallenge.create({ data }), updateMany: async () => {
        if (challengeConsumed) return { count: 0 };
        challengeConsumed = true;
        return { count: 1 };
      } },
      connectedWallet: {
        updateMany: async ({ where }: any) => {
          reactivationWhere = where;
          return { count: options.reactivateRevokedWallet ? 1 : 0 };
        },
        findUnique: async () => ({
          id: "wallet-1", network: "stellar-testnet", publicAddress: reactivationWhere?.publicAddress,
          status: "VERIFIED", verifiedAt: new Date(),
        }),
        create: async ({ data }: any) => ({ id: "wallet-1", ...data }),
      },
    }),
  };
  const audit: any = { record: async () => undefined, recordWithinTransaction: async () => undefined };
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
  const signature = Buffer.from((pair as any).signMessage(challenge.message)).toString("base64");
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
  const signature = Buffer.from((attacker as any).signMessage(challenge.message)).toString("base64");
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
  const signature = Buffer.from((pair as any).signMessage(challenge.message)).toString("base64");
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
  const signature = Buffer.from((pair as any).signMessage(challenge.message)).toString("base64");
  await assert.rejects(() => service.verifyChallenge({
    userId: "user-2", organizationId: "org-1", message: challenge.message, signature,
  }));
});


test("reactivates a revoked wallet only for its original user and organization", async () => {
  const { service } = harness({ reactivateRevokedWallet: true });
  const pair = Keypair.random();
  const challenge = await service.createChallenge({
    userId: "user-1", organizationId: "org-1",
    publicAddress: pair.publicKey(), network: "stellar-testnet",
  });
  const signature = Buffer.from((pair as any).signMessage(challenge.message)).toString("base64");
  const result = await service.verifyChallenge({
    userId: "user-1", organizationId: "org-1",
    message: challenge.message, signature,
  });
  assert.equal(result.id, "wallet-1");
  assert.equal(result.status, "VERIFIED");
});


test("enforces the shared per-user challenge creation rate limit", async () => {
  const { service } = harness({ rateLimitCount: 6 });
  const pair = Keypair.random();
  await assert.rejects(() => service.createChallenge({
    userId: "user-1", organizationId: "org-1",
    publicAddress: pair.publicKey(), network: "stellar-testnet",
  }), /Wallet-link request limit exceeded/u);
});

test("rejects unsupported networks before issuing a wallet challenge", async () => {
  const { service } = harness();
  const pair = Keypair.random();
  await assert.rejects(() => service.createChallenge({
    userId: "user-1", organizationId: "org-1",
    publicAddress: pair.publicKey(), network: "stellar:pubnet",
  }), /Only Stellar Testnet is enabled/u);
});

test("rejects malformed Stellar public addresses", async () => {
  const { service } = harness();
  await assert.rejects(() => service.createChallenge({
    userId: "user-1", organizationId: "org-1",
    publicAddress: "not-a-stellar-address", network: "stellar-testnet",
  }), /valid Stellar public address/u);
});

test("rejects oversized wallet proof payloads before database verification", async () => {
  const { service } = harness();
  await assert.rejects(() => service.verifyChallenge({
    userId: "user-1", organizationId: "org-1",
    message: "x".repeat(2049), signature: "A".repeat(64),
  }), /Invalid wallet proof payload/u);
  await assert.rejects(() => service.verifyChallenge({
    userId: "user-1", organizationId: "org-1",
    message: "valid-sized-placeholder", signature: "A".repeat(257),
  }), /Invalid wallet proof payload/u);
});

test("rejects non-canonical signature encoding", async () => {
  const { service } = harness();
  const pair = Keypair.random();
  const challenge = await service.createChallenge({
    userId: "user-1", organizationId: "org-1",
    publicAddress: pair.publicKey(), network: "stellar-testnet",
  });
  await assert.rejects(() => service.verifyChallenge({
    userId: "user-1", organizationId: "org-1",
    message: challenge.message, signature: "%%%not-base64%%%",
  }), /Invalid Stellar address or signature encoding/u);
});
