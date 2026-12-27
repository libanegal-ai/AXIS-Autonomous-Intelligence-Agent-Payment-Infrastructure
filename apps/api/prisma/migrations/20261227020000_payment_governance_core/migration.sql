-- AION X payment governance core. All amounts are exact decimal strings; no float arithmetic.
CREATE TYPE "PaymentIntentStatus" AS ENUM ('PENDING_APPROVAL','APPROVED','REJECTED','SUBMITTED','CONFIRMED','FAILED','EXPIRED');
CREATE TYPE "PaymentExecutionStatus" AS ENUM ('RECORDED','CONFIRMED','FAILED');

CREATE TABLE "PaymentPolicy" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "organizationId" UUID NOT NULL REFERENCES "Organization"("id") ON DELETE RESTRICT,
  "network" TEXT NOT NULL CHECK ("network" IN ('TESTNET','PUBLIC')),
  "assetCode" TEXT NOT NULL,
  "maxPerTransaction" NUMERIC(36,18) NOT NULL CHECK ("maxPerTransaction" > 0),
  "maxDailyTotal" NUMERIC(36,18) NOT NULL CHECK ("maxDailyTotal" > 0),
  "approvalCount" INTEGER NOT NULL DEFAULT 1 CHECK ("approvalCount" BETWEEN 1 AND 5),
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("organizationId","network","assetCode")
);

CREATE TABLE "PaymentIntent" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "organizationId" UUID NOT NULL REFERENCES "Organization"("id") ON DELETE RESTRICT,
  "agentId" UUID REFERENCES "Agent"("id") ON DELETE RESTRICT,
  "requestedByUserId" UUID NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT,
  "network" TEXT NOT NULL CHECK ("network" IN ('TESTNET','PUBLIC')),
  "assetCode" TEXT NOT NULL,
  "amount" NUMERIC(36,18) NOT NULL CHECK ("amount" > 0),
  "destination" TEXT NOT NULL,
  "memo" TEXT,
  "idempotencyKey" TEXT NOT NULL,
  "status" "PaymentIntentStatus" NOT NULL DEFAULT 'PENDING_APPROVAL',
  "expiresAt" TIMESTAMPTZ NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("organizationId","idempotencyKey")
);
CREATE INDEX "PaymentIntent_org_status_created_idx" ON "PaymentIntent"("organizationId","status","createdAt");
CREATE INDEX "PaymentIntent_agent_idx" ON "PaymentIntent"("agentId");

CREATE TABLE "PaymentApproval" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "intentId" UUID NOT NULL REFERENCES "PaymentIntent"("id") ON DELETE RESTRICT,
  "approverUserId" UUID NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT,
  "decision" TEXT NOT NULL CHECK ("decision" IN ('APPROVE','REJECT')),
  "reason" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("intentId","approverUserId")
);

CREATE TABLE "PaymentExecution" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "intentId" UUID NOT NULL UNIQUE REFERENCES "PaymentIntent"("id") ON DELETE RESTRICT,
  "transactionHash" TEXT UNIQUE,
  "status" "PaymentExecutionStatus" NOT NULL DEFAULT 'RECORDED',
  "network" TEXT NOT NULL,
  "submittedAt" TIMESTAMPTZ,
  "verifiedAt" TIMESTAMPTZ,
  "verificationSource" TEXT,
  "failureCode" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
