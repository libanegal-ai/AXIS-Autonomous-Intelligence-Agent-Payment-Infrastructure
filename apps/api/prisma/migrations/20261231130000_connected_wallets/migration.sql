CREATE TABLE "ConnectedWallet" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "network" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'VERIFIED',
    "verifiedAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ConnectedWallet_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "wallet_link_rate_limits" (
    "keyHash" VARCHAR(64) NOT NULL,
    "windowStart" TIMESTAMPTZ(6) NOT NULL,
    "requestCount" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "wallet_link_rate_limits_pkey" PRIMARY KEY ("keyHash", "windowStart")
);

CREATE UNIQUE INDEX "ConnectedWallet_network_address_key" ON "ConnectedWallet"("network", "address");
CREATE INDEX "ConnectedWallet_organizationId_userId_status_idx" ON "ConnectedWallet"("organizationId", "userId", "status");
CREATE INDEX "wallet_link_rate_limits_windowStart_idx" ON "wallet_link_rate_limits"("windowStart");

ALTER TABLE "ConnectedWallet"
  ADD CONSTRAINT "ConnectedWallet_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ConnectedWallet"
  ADD CONSTRAINT "ConnectedWallet_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
