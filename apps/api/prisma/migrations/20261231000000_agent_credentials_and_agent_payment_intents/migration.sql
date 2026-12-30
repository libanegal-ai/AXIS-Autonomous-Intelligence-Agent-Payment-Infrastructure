-- Least-privilege agent credentials and first-class agent payment request attribution.
CREATE TABLE "AgentCredential" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "agentId" UUID NOT NULL,
  "createdByUserId" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "revokedAt" TIMESTAMP(3),
  "lastUsedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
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
  ADD COLUMN "requestedByAgentId" UUID,
  ADD COLUMN "requestedByCredentialId" UUID;

ALTER TABLE "PaymentAuthorizationRequest"
  ADD CONSTRAINT "PaymentAuthorizationRequest_organizationId_requestedByAgen_fkey"
  FOREIGN KEY ("organizationId", "requestedByAgentId") REFERENCES "Agent"("organizationId", "id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PaymentAuthorizationRequest"
  ADD CONSTRAINT "PaymentAuthorizationRequest_organizationId_requestedByCredentialId_fkey"
  FOREIGN KEY ("organizationId", "requestedByCredentialId") REFERENCES "AgentCredential"("organizationId", "id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PaymentAuthorizationRequest"
  ADD CONSTRAINT "PaymentAuthorizationRequest_exactly_one_requester_check"
  CHECK (
    ("requestedByUserId" IS NOT NULL AND "requestedByAgentId" IS NULL AND "requestedByCredentialId" IS NULL) OR
    ("requestedByUserId" IS NULL AND "requestedByAgentId" IS NOT NULL AND "requestedByCredentialId" IS NOT NULL)
  );

CREATE INDEX "PaymentAuthorizationRequest_organizationId_requestedByAgent_idx"
  ON "PaymentAuthorizationRequest"("organizationId", "requestedByAgentId");
CREATE INDEX "PaymentAuthorizationRequest_organizationId_requestedByCredentialId_idx"
  ON "PaymentAuthorizationRequest"("organizationId", "requestedByCredentialId");

-- Shared per-credential sliding-window rate limit (60 requests per minute).
CREATE TABLE "AgentCredentialRateLimitAttempt" (
  "id" BIGSERIAL NOT NULL,
  "bucketKey" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AgentCredentialRateLimitAttempt_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AgentCredentialRateLimitAttempt_bucketKey_createdAt_idx"
  ON "AgentCredentialRateLimitAttempt"("bucketKey", "createdAt");
