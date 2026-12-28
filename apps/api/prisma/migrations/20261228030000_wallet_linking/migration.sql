CREATE TYPE "ConnectedWalletStatus" AS ENUM ('PENDING', 'VERIFIED', 'REVOKED');

CREATE TABLE "ConnectedWallet" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "network" TEXT NOT NULL,
  "publicAddress" TEXT NOT NULL,
  "provider" TEXT,
  "status" "ConnectedWalletStatus" NOT NULL DEFAULT 'PENDING',
  "verifiedAt" TIMESTAMP(3),
  "revokedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ConnectedWallet_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WalletLinkChallenge" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "network" TEXT NOT NULL,
  "publicAddress" TEXT NOT NULL,
  "challengeHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "consumedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "WalletLinkChallenge_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "wallet_link_rate_limits" (
  "key_hash" VARCHAR(64) NOT NULL,
  "window_start" TIMESTAMPTZ(6) NOT NULL,
  "request_count" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "wallet_link_rate_limits_pkey" PRIMARY KEY ("key_hash", "window_start")
);

CREATE UNIQUE INDEX "ConnectedWallet_network_publicAddress_key" ON "ConnectedWallet"("network", "publicAddress");
CREATE INDEX "ConnectedWallet_organizationId_userId_status_idx" ON "ConnectedWallet"("organizationId", "userId", "status");
CREATE UNIQUE INDEX "WalletLinkChallenge_challengeHash_key" ON "WalletLinkChallenge"("challengeHash");
CREATE INDEX "WalletLinkChallenge_userId_organizationId_expiresAt_idx" ON "WalletLinkChallenge"("userId", "organizationId", "expiresAt");
CREATE INDEX "WalletLinkChallenge_network_publicAddress_expiresAt_idx" ON "WalletLinkChallenge"("network", "publicAddress", "expiresAt");
CREATE INDEX "wallet_link_rate_limits_window_start_idx" ON "wallet_link_rate_limits"("window_start");

ALTER TABLE "ConnectedWallet" ADD CONSTRAINT "ConnectedWallet_membership_fkey"
  FOREIGN KEY ("organizationId", "userId") REFERENCES "Membership"("organizationId", "userId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WalletLinkChallenge" ADD CONSTRAINT "WalletLinkChallenge_membership_fkey"
  FOREIGN KEY ("organizationId", "userId") REFERENCES "Membership"("organizationId", "userId") ON DELETE CASCADE ON UPDATE CASCADE;
