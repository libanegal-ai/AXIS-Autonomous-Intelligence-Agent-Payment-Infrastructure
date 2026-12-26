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

CREATE UNIQUE INDEX "ConnectedWallet_network_publicAddress_key" ON "ConnectedWallet"("network", "publicAddress");
CREATE INDEX "ConnectedWallet_organizationId_userId_status_idx" ON "ConnectedWallet"("organizationId", "userId", "status");
CREATE UNIQUE INDEX "WalletLinkChallenge_challengeHash_key" ON "WalletLinkChallenge"("challengeHash");
CREATE INDEX "WalletLinkChallenge_userId_organizationId_expiresAt_idx" ON "WalletLinkChallenge"("userId", "organizationId", "expiresAt");
CREATE INDEX "WalletLinkChallenge_network_publicAddress_expiresAt_idx" ON "WalletLinkChallenge"("network", "publicAddress", "expiresAt");

ALTER TABLE "ConnectedWallet" ADD CONSTRAINT "ConnectedWallet_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ConnectedWallet" ADD CONSTRAINT "ConnectedWallet_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WalletLinkChallenge" ADD CONSTRAINT "WalletLinkChallenge_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WalletLinkChallenge" ADD CONSTRAINT "WalletLinkChallenge_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
