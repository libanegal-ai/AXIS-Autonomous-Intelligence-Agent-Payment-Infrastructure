CREATE TABLE "AgentCredential" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "agentId" UUID NOT NULL,
  "createdByUserId" UUID NOT NULL,
  "label" TEXT NOT NULL,
  "tokenPrefix" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "scopes" TEXT[] NOT NULL DEFAULT ARRAY['payments:intents:create']::TEXT[],
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "revokedAt" TIMESTAMP(3),
  "lastUsedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AgentCredential_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "AgentCredentialRateLimit" (
  "credentialId" UUID NOT NULL,
  "windowStart" TIMESTAMPTZ(6) NOT NULL,
  "requestCount" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "AgentCredentialRateLimit_pkey" PRIMARY KEY ("credentialId", "windowStart")
);
CREATE UNIQUE INDEX "AgentCredential_tokenHash_key" ON "AgentCredential"("tokenHash");
CREATE INDEX "AgentCredential_organizationId_agentId_revokedAt_idx" ON "AgentCredential"("organizationId", "agentId", "revokedAt");
CREATE INDEX "AgentCredential_expiresAt_idx" ON "AgentCredential"("expiresAt");
CREATE INDEX "AgentCredentialRateLimit_windowStart_idx" ON "AgentCredentialRateLimit"("windowStart");
ALTER TABLE "AgentCredential" ADD CONSTRAINT "AgentCredential_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AgentCredential" ADD CONSTRAINT "AgentCredential_agentId_fkey"
  FOREIGN KEY ("agentId") REFERENCES "Agent"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AgentCredential" ADD CONSTRAINT "AgentCredential_createdByUserId_fkey"
  FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AgentCredentialRateLimit" ADD CONSTRAINT "AgentCredentialRateLimit_credentialId_fkey"
  FOREIGN KEY ("credentialId") REFERENCES "AgentCredential"("id") ON DELETE CASCADE ON UPDATE CASCADE;
