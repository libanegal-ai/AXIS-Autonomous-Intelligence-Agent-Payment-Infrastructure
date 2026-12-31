CREATE TABLE IF NOT EXISTS "ConnectedWallet" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "network" TEXT NOT NULL,
  "address" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "verifiedAt" TIMESTAMP(3) NOT NULL,
  "revokedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ConnectedWallet_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "ConnectedWallet_organizationId_network_address_key"
  ON "ConnectedWallet"("organizationId", "network", "address");
CREATE INDEX IF NOT EXISTS "ConnectedWallet_organizationId_network_status_idx"
  ON "ConnectedWallet"("organizationId", "network", "status");
CREATE INDEX IF NOT EXISTS "ConnectedWallet_userId_status_idx"
  ON "ConnectedWallet"("userId", "status");
CREATE INDEX IF NOT EXISTS "ConnectedWallet_network_address_idx"
  ON "ConnectedWallet"("network", "address");
DO $$ BEGIN
  ALTER TABLE "ConnectedWallet" ADD CONSTRAINT "ConnectedWallet_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "ConnectedWallet" ADD CONSTRAINT "ConnectedWallet_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "WalletLinkChallenge" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "createdByUserId" UUID NOT NULL,
  "label" TEXT NOT NULL,
  "network" TEXT NOT NULL,
  "address" TEXT NOT NULL,
  "domain" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "messageHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "consumedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "WalletLinkChallenge_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "WalletLinkChallenge_organizationId_createdByUserId_expiresAt_idx"
  ON "WalletLinkChallenge"("organizationId", "createdByUserId", "expiresAt");
CREATE INDEX IF NOT EXISTS "WalletLinkChallenge_messageHash_consumedAt_idx"
  ON "WalletLinkChallenge"("messageHash", "consumedAt");
DO $$ BEGIN
  ALTER TABLE "WalletLinkChallenge" ADD CONSTRAINT "WalletLinkChallenge_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "WalletLinkChallenge" ADD CONSTRAINT "WalletLinkChallenge_createdByUserId_fkey"
    FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
