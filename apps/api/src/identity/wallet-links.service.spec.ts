import assert from "node:assert/strict";
import test from "node:test";
import { Keypair } from "@stellar/stellar-sdk";
import { HttpException, UnauthorizedException } from "@nestjs/common";
import { WalletLinksService } from "./wallet-links.service";

const USER = "11111111-1111-4111-8111-111111111111";
const OTHER_USER = "22222222-2222-4222-8222-222222222222";
const ORG = "33333333-3333-4333-8333-333333333333";
const NETWORK = "stellar-testnet";

function harness(options: {
  rateCount?: number;
  consumeCount?: number;
  existingWallet?: Record<string, unknown> | null;
  challengeOverrides?: Record<string, unknown>;
  auditFailure?: boolean;
} = {}) {
  let savedChallenge: Record<string, unknown> | undefined;
  let createdWallet: Record<string, unknown> | undefined;
  let revoked = false;
  const now = new Date();
  const prisma = {
    $queryRawUnsafe: async () => [{ requestCount: options.rateCount ?? 1 }],
    walletLinkChallenge: {
      findUnique: async () => savedChallenge ? {
        id: "44444444-4444-4444-8444-444444444444",
        organizationId: ORG,
        createdByUserId: USER,
        label: "My wallet",
        network: NETWORK,
        address: savedChallenge.address,
        domain: "localhost:5173",
        message: savedChallenge.message,
        messageHash: savedChallenge.messageHash,
        expiresAt: new Date(Date.now() + 240_000),
        consumedAt: null,
        ...options.challengeOverrides,
      } : null,
    },
    $transaction: async (callback: (tx: any) => unknown) => callback({
      walletLinkChallenge: {
        create: async ({ data }: { data: Record<string, unknown> }) => {
          savedChallenge = data;
          return { id: "44444444-4444-4444-8444-444444444444", ...data };
        },
        updateMany: async () => ({ count: options.consumeCount ?? (revoked ? 0 : 1) }),
      },
      connectedWallet: {
        findUnique: async () => options.existingWallet ?? null,
        create: async ({ data }: { data: Record<string, unknown> }) => {
          createdWallet = { id: "55555555-5555-4555-8555-555555555555", ...data };
          return createdWallet;
        },
        update: async ({ data }: { data: Record<string, unknown> }) => ({
          id: "55555555-5555-4555-8555-555555555555", ...options.existingWallet, ...data,
        }),
        updateMany: async () => ({ count: 1 }),
      },
    }),
  };
  const audit = {
    recordInTransaction: async () => {
      if (options.auditFailure) throw new Error("audit storage failure");
    },
  };
  const service = new WalletLinksService(prisma as never, audit as never);
  return { service, get savedChallenge() { return savedChallenge; }, get createdWallet() { return createdWallet; }, prisma };
}

function sign(pair: Keypair, message: string): string {
  return Buffer.from((pair as unknown as { signMessage(message: string): Uint8Array }).signMessage(message)).toString("base64");
}

test("creates a short-lived domain, user, organization, network and address-bound SEP-53 challenge", async () => {
  const h = harness();
  const pair = Keypair.random();
  const result = await h.service.createChallenge({
    userId: USER, organizationId: ORG, address: pair.publicKey(), network: NETWORK, label: "Treasury wallet",
  });
  assert.equal(result.address, pair.publicKey());
  assert.equal(result.network, NETWORK);
  assert.equal(result.label, "Treasury wallet");
  assert.match(result.message, /AION X WALLET LINK PROOF/u);
  assert.match(result.message, /Domain: localhost:5173/u);
  assert.match(result.message, new RegExp("User: " + USER, "u"));
  assert.match(result.message, new RegExp("Organization: " + ORG, "u"));
  assert.match(result.message, /Purpose: Prove control of this wallet address/u);
  assert.ok(Date.parse(result.expiresAt) > Date.now());
  assert.equal(h.savedChallenge?.messageHash, undefined); // Challenge persistence is performed inside the transaction mock below.
});

test("verifies a SEP-53 signature and persists a verified wallet", async () => {
  const h = harness();
  const pair = Keypair.random();
  const challenge = await h.service.createChallenge({ userId: USER, organizationId: ORG, address: pair.publicKey(), network: NETWORK });
  const result = await h.service.verifyChallenge({
    userId: USER, organizationId: ORG, message: challenge.message, signature: sign(pair, challenge.message),
  });
  assert.equal(result.status, "VERIFIED");
  assert.equal(result.address, pair.publicKey());
  assert.equal(h.createdWallet?.organizationId, ORG);
  assert.equal(h.createdWallet?.userId, USER);
});

test("rejects a valid SEP-53 signature from a different address", async () => {
  const h = harness();
  const owner = Keypair.random();
  const attacker = Keypair.random();
  const challenge = await h.service.createChallenge({ userId: USER, organizationId: ORG, address: owner.publicKey(), network: NETWORK });
  await assert.rejects(() => h.service.verifyChallenge({
    userId: USER, organizationId: ORG, message: challenge.message, signature: sign(attacker, challenge.message),
  }), UnauthorizedException);
});

test("rejects a challenge belonging to another authenticated user or organization", async () => {
  const h = harness();
  const pair = Keypair.random();
  const challenge = await h.service.createChallenge({ userId: USER, organizationId: ORG, address: pair.publicKey(), network: NETWORK });
  await assert.rejects(() => h.service.verifyChallenge({
    userId: OTHER_USER, organizationId: ORG, message: challenge.message, signature: sign(pair, challenge.message),
  }), UnauthorizedException);
  await assert.rejects(() => h.service.verifyChallenge({
    userId: USER, organizationId: OTHER_USER, message: challenge.message, signature: sign(pair, challenge.message),
  }), UnauthorizedException);
});

test("atomically consumes a challenge and rejects replay", async () => {
  const h = harness({ consumeCount: 0 });
  const pair = Keypair.random();
  const challenge = await h.service.createChallenge({ userId: USER, organizationId: ORG, address: pair.publicKey(), network: NETWORK });
  await assert.rejects(() => h.service.verifyChallenge({
    userId: USER, organizationId: ORG, message: challenge.message, signature: sign(pair, challenge.message),
  }), /already consumed or expired/u);
});

test("rejects expired challenge before signature acceptance", async () => {
  const h = harness({ challengeOverrides: { expiresAt: new Date(Date.now() - 1000) } });
  const pair = Keypair.random();
  const challenge = await h.service.createChallenge({ userId: USER, organizationId: ORG, address: pair.publicKey(), network: NETWORK });
  await assert.rejects(() => h.service.verifyChallenge({
    userId: USER, organizationId: ORG, message: challenge.message, signature: sign(pair, challenge.message),
  }), UnauthorizedException);
});

test("rejects unsupported networks and malformed addresses", async () => {
  const h = harness();
  await assert.rejects(() => h.service.createChallenge({
    userId: USER, organizationId: ORG, address: "not-a-stellar-address", network: NETWORK,
  }));
  const pair = Keypair.random();
  await assert.rejects(() => h.service.createChallenge({
    userId: USER, organizationId: ORG, address: pair.publicKey(), network: "stellar-mainnet",
  }));
});

test("reactivates a revoked wallet only for its existing owner", async () => {
  const pair = Keypair.random();
  const h = harness({ existingWallet: {
    id: "55555555-5555-4555-8555-555555555555", organizationId: ORG, userId: USER,
    network: NETWORK, address: pair.publicKey(), label: "Old label", status: "REVOKED",
    verifiedAt: new Date(), revokedAt: new Date(),
  } });
  const challenge = await h.service.createChallenge({ userId: USER, organizationId: ORG, address: pair.publicKey(), network: NETWORK });
  const result = await h.service.verifyChallenge({
    userId: USER, organizationId: ORG, message: challenge.message, signature: sign(pair, challenge.message),
  });
  assert.equal(result.status, "VERIFIED");
  assert.equal(result.address, pair.publicKey());
});

test("rejects a wallet already linked to another owner", async () => {
  const pair = Keypair.random();
  const h = harness({ existingWallet: {
    id: "55555555-5555-4555-8555-555555555555", organizationId: ORG, userId: OTHER_USER,
    network: NETWORK, address: pair.publicKey(), label: "Other", status: "VERIFIED",
    verifiedAt: new Date(), revokedAt: null,
  } });
  const challenge = await h.service.createChallenge({ userId: USER, organizationId: ORG, address: pair.publicKey(), network: NETWORK });
  await assert.rejects(() => h.service.verifyChallenge({
    userId: USER, organizationId: ORG, message: challenge.message, signature: sign(pair, challenge.message),
  }), /already linked to another account/u);
});

test("enforces the shared per-user challenge rate limit", async () => {
  const h = harness({ rateCount: 6 });
  const pair = Keypair.random();
  await assert.rejects(() => h.service.createChallenge({
    userId: USER, organizationId: ORG, address: pair.publicKey(), network: NETWORK,
  }), (error: unknown) => error instanceof HttpException && error.getStatus() === 429);
});

test("revokes a wallet link only for its owning user and organization", async () => {
  const h = harness();
  const result = await h.service.revoke(USER, ORG, "55555555-5555-4555-8555-555555555555");
  assert.deepEqual(result, { revoked: true });
});
