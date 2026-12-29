CREATE TYPE "PaymentAuthorizationStatus" AS ENUM (
  'PENDING_APPROVAL', 'AUTHORIZED', 'REJECTED', 'EXECUTED', 'CANCELLED', 'EXPIRED'
);
CREATE TYPE "PaymentAuthorizationDecision" AS ENUM ('APPROVE', 'REJECT');

CREATE TABLE "AgentSpendingPolicy" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "agentId" UUID,
  "scopeKey" TEXT NOT NULL,
  "assetCode" TEXT NOT NULL,
  "perTransactionLimit" DECIMAL(36,18) NOT NULL,
  "dailyLimit" DECIMAL(36,18) NOT NULL,
  "monthlyLimit" DECIMAL(36,18) NOT NULL,
  "approvalThreshold" DECIMAL(36,18) NOT NULL,
  "allowedRecipients" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "allowedNetworks" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "enabled" BOOLEAN NOT NULL DEFAULT TRUE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AgentSpendingPolicy_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AgentSpendingPolicy_limits_check" CHECK (
    "perTransactionLimit" > 0 AND
    "dailyLimit" >= "perTransactionLimit" AND
    "monthlyLimit" >= "dailyLimit" AND
    "approvalThreshold" >= 0
  )
);

CREATE TABLE "PaymentAuthorizationRequest" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "agentId" UUID NOT NULL,
  "policyId" UUID NOT NULL,
  "requestedByUserId" UUID NOT NULL,
  "approvedByUserId" UUID,
  "idempotencyKey" TEXT NOT NULL,
  "amount" DECIMAL(36,18) NOT NULL,
  "assetCode" TEXT NOT NULL,
  "network" TEXT NOT NULL,
  "recipient" TEXT NOT NULL,
  "status" "PaymentAuthorizationStatus" NOT NULL DEFAULT 'PENDING_APPROVAL',
  "decision" "PaymentAuthorizationDecision",
  "decisionReason" TEXT,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "decidedAt" TIMESTAMP(3),
  "executedAt" TIMESTAMP(3),
  CONSTRAINT "PaymentAuthorizationRequest_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PaymentAuthorizationRequest_amount_check" CHECK ("amount" > 0),
  CONSTRAINT "PaymentAuthorizationRequest_decision_check" CHECK (
    ("status" = 'PENDING_APPROVAL' AND "decision" IS NULL AND "approvedByUserId" IS NULL AND "decidedAt" IS NULL)
    OR ("status" = 'AUTHORIZED' AND (
      ("decision" IS NULL AND "approvedByUserId" IS NULL AND "decidedAt" IS NULL)
      OR ("decision" = 'APPROVE' AND "approvedByUserId" IS NOT NULL AND "decidedAt" IS NOT NULL)
    ))
    OR ("status" = 'REJECTED' AND "decision" = 'REJECT' AND "approvedByUserId" IS NOT NULL AND "decidedAt" IS NOT NULL)
    OR ("status" IN ('EXECUTED', 'CANCELLED', 'EXPIRED'))
  )
);

CREATE TABLE "OrganizationPaymentControl" (
  "organizationId" UUID NOT NULL,
  "frozen" BOOLEAN NOT NULL DEFAULT FALSE,
  "freezeReason" TEXT,
  "updatedById" UUID,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "OrganizationPaymentControl_pkey" PRIMARY KEY ("organizationId")
);

CREATE UNIQUE INDEX "Agent_organizationId_id_key" ON "Agent"("organizationId", "id");
CREATE UNIQUE INDEX "AgentSpendingPolicy_organizationId_id_key" ON "AgentSpendingPolicy"("organizationId", "id");
CREATE UNIQUE INDEX "AgentSpendingPolicy_organizationId_scopeKey_assetCode_key"
  ON "AgentSpendingPolicy"("organizationId", "scopeKey", "assetCode");
CREATE INDEX "AgentSpendingPolicy_organizationId_agentId_enabled_idx"
  ON "AgentSpendingPolicy"("organizationId", "agentId", "enabled");
CREATE UNIQUE INDEX "PaymentAuthorizationRequest_organizationId_idempotencyKey_key"
  ON "PaymentAuthorizationRequest"("organizationId", "idempotencyKey");
CREATE INDEX "PaymentAuthorizationRequest_organizationId_agentId_status_createdAt_idx"
  ON "PaymentAuthorizationRequest"("organizationId", "agentId", "status", "createdAt");
CREATE INDEX "PaymentAuthorizationRequest_organizationId_status_expiresAt_idx"
  ON "PaymentAuthorizationRequest"("organizationId", "status", "expiresAt");

ALTER TABLE "AgentSpendingPolicy"
  ADD CONSTRAINT "AgentSpendingPolicy_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "AgentSpendingPolicy_agentId_fkey"
  FOREIGN KEY ("agentId") REFERENCES "Agent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PaymentAuthorizationRequest"
  ADD CONSTRAINT "PaymentAuthorizationRequest_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "PaymentAuthorizationRequest_agentId_fkey"
  FOREIGN KEY ("agentId") REFERENCES "Agent"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "PaymentAuthorizationRequest_policyId_fkey"
  FOREIGN KEY ("policyId") REFERENCES "AgentSpendingPolicy"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "PaymentAuthorizationRequest_requestedByUserId_fkey"
  FOREIGN KEY ("requestedByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "PaymentAuthorizationRequest_approvedByUserId_fkey"
  FOREIGN KEY ("approvedByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "OrganizationPaymentControl"
  ADD CONSTRAINT "OrganizationPaymentControl_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "OrganizationPaymentControl_updatedById_fkey"
  FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Defense in depth: database-level tenant consistency for agent and policy references.
ALTER TABLE "AgentSpendingPolicy"
  ADD CONSTRAINT "AgentSpendingPolicy_org_agent_fkey"
  FOREIGN KEY ("organizationId", "agentId")
  REFERENCES "Agent"("organizationId", "id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PaymentAuthorizationRequest"
  ADD CONSTRAINT "PaymentAuthorizationRequest_org_agent_fkey"
  FOREIGN KEY ("organizationId", "agentId")
  REFERENCES "Agent"("organizationId", "id")
  ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "PaymentAuthorizationRequest_org_policy_fkey"
  FOREIGN KEY ("organizationId", "policyId")
  REFERENCES "AgentSpendingPolicy"("organizationId", "id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
