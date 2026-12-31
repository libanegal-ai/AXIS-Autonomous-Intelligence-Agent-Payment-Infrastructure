CREATE TABLE "AgentCredential" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "agentId" UUID NOT NULL,
    "issuedByUserId" UUID NOT NULL,
    "label" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "scopes" TEXT[] NOT NULL DEFAULT ARRAY['payment_intents:create']::TEXT[],
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "activatedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "lastUsedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AgentCredential_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AgentCredential_tokenHash_key" ON "AgentCredential"("tokenHash");
CREATE INDEX "AgentCredential_organizationId_agentId_revokedAt_expiresAt_idx"
  ON "AgentCredential"("organizationId", "agentId", "revokedAt", "expiresAt");
CREATE INDEX "AgentCredential_issuedByUserId_createdAt_idx"
  ON "AgentCredential"("issuedByUserId", "createdAt");

ALTER TABLE "AgentCredential"
  ADD CONSTRAINT "AgentCredential_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "AgentCredential"
  ADD CONSTRAINT "AgentCredential_organizationId_agentId_fkey"
  FOREIGN KEY ("organizationId", "agentId") REFERENCES "Agent"("organizationId", "id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "AgentCredential"
  ADD CONSTRAINT "AgentCredential_issuedByUserId_fkey"
  FOREIGN KEY ("issuedByUserId") REFERENCES "User"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
