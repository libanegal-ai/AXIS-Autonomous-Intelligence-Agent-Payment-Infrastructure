CREATE TYPE "PaymentIntentStatus" AS ENUM (
  'PENDING_HUMAN_APPROVAL',
  'READY_FOR_OWNER_SIGNATURE',
  'OWNER_APPROVED',
  'REJECTED',
  'SUBMITTED',
  'CONFIRMED',
  'FAILED',
  'CANCELLED'
);

CREATE TABLE "PaymentPolicy" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "agentId" UUID NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1,
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  "maxPerTransaction" DECIMAL(36,7) NOT NULL,
  "dailyLimit" DECIMAL(36,7) NOT NULL,
  "approvalThreshold" DECIMAL(36,7) NOT NULL,
  "allowedAssets" TEXT[] NOT NULL,
  "allowedRecipients" TEXT[] NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PaymentPolicy_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PaymentIntent" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "agentId" UUID NOT NULL,
  "policyId" UUID NOT NULL,
  "createdByUserId" UUID NOT NULL,
  "approvedByUserId" UUID,
  "idempotencyKey" TEXT NOT NULL,
  "amount" DECIMAL(36,7) NOT NULL,
  "assetId" TEXT NOT NULL,
  "recipient" TEXT NOT NULL,
  "memo" TEXT,
  "status" "PaymentIntentStatus" NOT NULL,
  "decisionReason" TEXT NOT NULL,
  "policyVersion" INTEGER NOT NULL,
  "transactionHash" TEXT,
  "approvedAt" TIMESTAMP(3),
  "submittedAt" TIMESTAMP(3),
  "confirmedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PaymentIntent_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PaymentPolicy_agentId_key" ON "PaymentPolicy"("agentId");
CREATE INDEX "PaymentPolicy_organizationId_enabled_idx" ON "PaymentPolicy"("organizationId", "enabled");
CREATE UNIQUE INDEX "PaymentIntent_transactionHash_key" ON "PaymentIntent"("transactionHash");
CREATE UNIQUE INDEX "PaymentIntent_organizationId_idempotencyKey_key" ON "PaymentIntent"("organizationId", "idempotencyKey");
CREATE INDEX "PaymentIntent_organizationId_status_createdAt_idx" ON "PaymentIntent"("organizationId", "status", "createdAt");
CREATE INDEX "PaymentIntent_agentId_createdAt_idx" ON "PaymentIntent"("agentId", "createdAt");

ALTER TABLE "PaymentPolicy" ADD CONSTRAINT "PaymentPolicy_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PaymentPolicy" ADD CONSTRAINT "PaymentPolicy_agentId_fkey"
  FOREIGN KEY ("agentId") REFERENCES "Agent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "PaymentIntent" ADD CONSTRAINT "PaymentIntent_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PaymentIntent" ADD CONSTRAINT "PaymentIntent_agentId_fkey"
  FOREIGN KEY ("agentId") REFERENCES "Agent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PaymentIntent" ADD CONSTRAINT "PaymentIntent_policyId_fkey"
  FOREIGN KEY ("policyId") REFERENCES "PaymentPolicy"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PaymentIntent" ADD CONSTRAINT "PaymentIntent_createdByUserId_fkey"
  FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PaymentIntent" ADD CONSTRAINT "PaymentIntent_approvedByUserId_fkey"
  FOREIGN KEY ("approvedByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
