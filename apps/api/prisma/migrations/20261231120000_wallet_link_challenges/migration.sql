CREATE TABLE "WalletLinkChallenge" (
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

CREATE UNIQUE INDEX "WalletLinkChallenge_messageHash_key" ON "WalletLinkChallenge"("messageHash");

CREATE INDEX "WalletLinkChallenge_organizationId_createdByUserId_expiresAt_idx"
  ON "WalletLinkChallenge"("organizationId", "createdByUserId", "expiresAt");
CREATE INDEX "WalletLinkChallenge_network_address_expiresAt_idx"
  ON "WalletLinkChallenge"("network", "address", "expiresAt");

ALTER TABLE "WalletLinkChallenge"
  ADD CONSTRAINT "WalletLinkChallenge_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "WalletLinkChallenge"
  ADD CONSTRAINT "WalletLinkChallenge_createdByUserId_fkey"
  FOREIGN KEY ("createdByUserId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
