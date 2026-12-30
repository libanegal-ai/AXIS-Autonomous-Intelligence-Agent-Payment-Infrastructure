-- Least-privilege agent credentials and first-class agent payment request attribution.
CREATE TABLE "AgentCredential" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "agentId" UUID NOT NULL,
  "createdByUserId" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMPTZ(6) NOT NULL,
  "revokedAt" TIMESTAMPTZ(6),
  "lastUsedAt" TIMESTAMPTZ(6),
  "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AgentCredential_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AgentCredential_tokenHash_key" ON "AgentCredential"("tokenHash");
CREATE UNIQUE INDEX "AgentCredential_organizationId_id_key" ON "AgentCredential"("organizationId", "id");
CREATE INDEX "AgentCredential_organizationId_agentId_revokedAt_expiresAt_idx"
  ON "AgentCredential"("organizationId", "agentId", "revokedAt", "expiresAt");

ALTER TABLE "AgentCredential"
  ADD CONSTRAINT "AgentCredential_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AgentCredential"
  ADD CONSTRAINT "AgentCredential_organizationId_agentId_fkey"
  FOREIGN KEY ("organizationId", "agentId") REFERENCES "Agent"("organizationId", "id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AgentCredential"
  ADD CONSTRAINT "AgentCredential_createdByUserId_fkey"
  FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PaymentAuthorizationRequest"
  ALTER COLUMN "requestedByUserId" DROP NOT NULL,
  ADD COLUMN "requestedByAgentId" UUID;

ALTER TABLE "PaymentAuthorizationRequest"
  ADD CONSTRAINT "PaymentAuthorizationRequest_organizationId_requestedByAgentId_fkey"
  FOREIGN KEY ("organizationId", "requestedByAgentId") REFERENCES "Agent"("organizationId", "id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PaymentAuthorizationRequest"
  ADD CONSTRAINT "PaymentAuthorizationRequest_exactly_one_requester_check"
  CHECK (
    ("requestedByUserId" IS NOT NULL AND "requestedByAgentId" IS NULL) OR
    ("requestedByUserId" IS NULL AND "requestedByAgentId" IS NOT NULL)
  );

CREATE INDEX "PaymentAuthorizationRequest_organizationId_requestedByAgentId_idx"
  ON "PaymentAuthorizationRequest"("organizationId", "requestedByAgentId");
