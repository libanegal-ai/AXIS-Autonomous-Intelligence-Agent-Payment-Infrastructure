import assert from "node:assert/strict";
import testCase from "node:test";
import { ConflictException, NotFoundException, UnauthorizedException } from "@nestjs/common";
import { Keypair } from "@stellar/stellar-sdk";
import { WalletLinkService } from "./wallet-link.service";
import { AuthRateLimiter } from "../identity/auth-rate-limiter";

const ORGANIZATION_ID = "11111111-1111-4111-8111-111111111111";
const USER_ID = "22222222-2222-4222-8222-222222222222";

function createHarness() {
  const pair = Keypair.random();
  let storedChallenge: Record<string, unknown> | null = null;
  let wallet: Record<string, unknown> | null = null;
  let auditEvents = 0;
  const prisma = {
    wallet: {
      findFirst: async () => null,
    },
    walletLinkChallenge: {
      findFirst: async () => storedChallenge,
    },
    $transaction: async (callback: (tx: unknown) => unknown) => callback({
      walletLinkChallenge: {
        create: async ({ data, select }: { data: Record<string, unknown>; select: Record<string, boolean> }) => {
          storedChallenge = { ...data };
          return Object.fromEntries(Object.keys(select).map((key) => [key, data[key]]));
        },
        updateMany: async ({ where, data }: { where: Record<string, unknown>; data: Record<string, unknown> }) => {
          if (!storedChallenge || storedChallenge.consumedAt || (storedChallenge.expiresAt as Date) <= (where.expiresAt as { gt: Date }).gt) return { count: 0 };
          storedChallenge = { ...storedChallenge, ...data };
          return { count: 1 };
        },
      },
      wallet: {
        create: async ({ data, select }: { data: Record<string, unknown>; select: Record<string, boolean> }) => {
          wallet = { id: "33333333-3333-4333-8333-333333333333", ...data, createdAt: new Date() };
          return Object.fromEntries(Object.keys(select).map((key) => [key, wallet?.[key]]));
        },
      },
    }),
  };
  const audit = { recordInTransaction: async () => { auditEvents += 1; } };
  const service = new WalletLinkService(prisma as never, audit as never, new AuthRateLimiter());
  return {
    pair, service, auditCount: () => auditEvents,
    challenge: () => storedChallenge, linkedWallet: () => wallet,
  };
}

testCase("issues a domain-bound SEP-53 challenge and links only after valid signature", async () => {
  const harness = createHarness();
  const challenge = await harness.service.createChallenge(ORGANIZATION_ID, USER_ID, {
    address: harness.pair.publicKey(), label: "Treasury wallet", network: "stellar-testnet",
  });
  assert.equal(challenge.signingStandard, "SEP-53");
  assert.match(challenge.message, /AION X — Verify Stellar Wallet Ownership/u);
  assert.match(challenge.message, /Domain: http:\/\/localhost:5173/u);
  assert.match(challenge.message, /Nonce: [A-Za-z0-9_-]{43}/u);
  assert.equal(challenge.expiresInSeconds, 300);

  const signature = Buffer.from(harness.pair.signMessage(challenge.message)).toString("base64");
  const result = await harness.service.verifyChallenge(ORGANIZATION_ID, USER_ID, challenge.id, signature);
  assert.equal(result.ownershipVerified, true);
  assert.equal(result.wallet.address, harness.pair.publicKey());
  assert.equal(result.wallet.network, "stellar-testnet");
  assert.equal(result.wallet.status, "ACTIVE");
  assert.equal(result.wallet.walletType, "EXTERNAL");
  assert.equal(result.wallet.custodyMode, "NON_CUSTODIAL");
  assert.ok(harness.challenge()?.consumedAt);
  assert.equal(harness.auditCount(), 2);
});

testCase("rejects invalid SEP-53 signatures without consuming the challenge", async () => {
  const harness = createHarness();
  const challenge = await harness.service.createChallenge(ORGANIZATION_ID, USER_ID, {
    address: harness.pair.publicKey(), label: "Wallet", network: "stellar-testnet",
  });
  const wrongPair = Keypair.random();
  const signature = Buffer.from(wrongPair.signMessage(challenge.message)).toString("base64");
  await assert.rejects(
    () => harness.service.verifyChallenge(ORGANIZATION_ID, USER_ID, challenge.id, signature),
    UnauthorizedException,
  );
  assert.equal(harness.challenge()?.consumedAt, undefined);
  assert.equal(harness.auditCount(), 1);
});

testCase("rejects replay after a successful wallet link", async () => {
  const harness = createHarness();
  const challenge = await harness.service.createChallenge(ORGANIZATION_ID, USER_ID, {
    address: harness.pair.publicKey(), label: "Wallet", network: "stellar-testnet",
  });
  const signature = Buffer.from(harness.pair.signMessage(challenge.message)).toString("base64");
  await harness.service.verifyChallenge(ORGANIZATION_ID, USER_ID, challenge.id, signature);
  await assert.rejects(
    () => harness.service.verifyChallenge(ORGANIZATION_ID, USER_ID, challenge.id, signature),
    ConflictException,
  );
  assert.equal(harness.auditCount(), 2);
});

testCase("rejects a challenge requested by a different organization user", async () => {
  const harness = createHarness();
  const challenge = await harness.service.createChallenge(ORGANIZATION_ID, USER_ID, {
    address: harness.pair.publicKey(), label: "Wallet", network: "stellar-testnet",
  });
  await assert.rejects(
    () => harness.service.verifyChallenge(ORGANIZATION_ID, "44444444-4444-4444-8444-444444444444", challenge.id, "invalid"),
    NotFoundException,
  );
});

testCase("rejects non-Testnet networks and invalid Stellar addresses", async () => {
  const harness = createHarness();
  await assert.rejects(
    () => harness.service.createChallenge(ORGANIZATION_ID, USER_ID, {
      address: harness.pair.publicKey(), label: "Wallet", network: "stellar-mainnet",
    }),
    ConflictException,
  );
  await assert.rejects(
    () => harness.service.createChallenge(ORGANIZATION_ID, USER_ID, {
      address: "not-a-stellar-address", label: "Wallet", network: "stellar-testnet",
    }),
    ConflictException,
  );
});

testCase("rejects non-canonical signatures and expired challenges", async () => {
  const harness = createHarness();
  const challenge = await harness.service.createChallenge(ORGANIZATION_ID, USER_ID, {
    address: harness.pair.publicKey(), label: "Wallet", network: "stellar-testnet",
  });
  await assert.rejects(
    () => harness.service.verifyChallenge(ORGANIZATION_ID, USER_ID, challenge.id, "not-base64"),
    UnauthorizedException,
  );
  const stored = harness.challenge();
  if (stored) stored.expiresAt = new Date(Date.now() - 1000);
  await assert.rejects(
    () => harness.service.verifyChallenge(ORGANIZATION_ID, USER_ID, challenge.id, "not-base64"),
    ConflictException,
  );
});
