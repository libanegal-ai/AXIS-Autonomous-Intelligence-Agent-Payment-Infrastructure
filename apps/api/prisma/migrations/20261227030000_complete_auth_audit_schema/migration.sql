-- Complete the authentication, MFA and audit-chain tables represented in schema.prisma.
-- This migration intentionally refuses to fabricate hashes for historical audit rows.
-- If AuditEvent already contains rows, stop and perform an application-level, independently
-- verified audit-chain backfill before retrying. Never silently mark legacy events as verified.

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "AuditEvent" LIMIT 1) THEN
    RAISE EXCEPTION
      'AION_X_AUDIT_BACKFILL_REQUIRED: AuditEvent contains rows; refusing to invent a verifiable hash chain';
  END IF;
END
$$;

ALTER TABLE "AuditEvent"
  ADD COLUMN IF NOT EXISTS "sequence" BIGINT,
  ADD COLUMN IF NOT EXISTS "previousHash" TEXT,
  ADD COLUMN IF NOT EXISTS "eventHash" TEXT,
  ADD COLUMN IF NOT EXISTS "ipAddress" TEXT,
  ADD COLUMN IF NOT EXISTS "userAgent" TEXT;

ALTER TABLE "AuditEvent"
  ALTER COLUMN "sequence" SET NOT NULL,
  ALTER COLUMN "previousHash" SET NOT NULL,
  ALTER COLUMN "eventHash" SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "AuditEvent_organizationId_sequence_key"
  ON "AuditEvent"("organizationId", "sequence");
CREATE UNIQUE INDEX IF NOT EXISTS "AuditEvent_organizationId_eventHash_key"
  ON "AuditEvent"("organizationId", "eventHash");

CREATE TABLE "AuditChainHead" (
  "organizationId" UUID NOT NULL,
  "lastSequence" BIGINT NOT NULL DEFAULT 0,
  "lastHash" TEXT,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AuditChainHead_pkey" PRIMARY KEY ("organizationId")
);
ALTER TABLE "AuditChainHead"
  ADD CONSTRAINT "AuditChainHead_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

-- Seed an empty genesis head for every existing organization.
INSERT INTO "AuditChainHead" ("organizationId", "lastSequence", "lastHash", "updatedAt")
SELECT "id", 0, NULL, CURRENT_TIMESTAMP
FROM "Organization";

CREATE TABLE "AuthSession" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "revokedAt" TIMESTAMP(3),
  "lastSeenAt" TIMESTAMP(3),
  "userAgent" TEXT,
  "ipAddress" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuthSession_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AuthSession_tokenHash_key" ON "AuthSession"("tokenHash");
CREATE INDEX "AuthSession_userId_expiresAt_idx" ON "AuthSession"("userId", "expiresAt");
CREATE INDEX "AuthSession_expiresAt_idx" ON "AuthSession"("expiresAt");
ALTER TABLE "AuthSession"
  ADD CONSTRAINT "AuthSession_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "MfaCredential" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "encryptedSecret" TEXT NOT NULL,
  "enabledAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MfaCredential_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "MfaCredential_userId_key" ON "MfaCredential"("userId");
ALTER TABLE "MfaCredential"
  ADD CONSTRAINT "MfaCredential_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "MfaRecoveryCode" (
  "id" UUID NOT NULL,
  "credentialId" UUID NOT NULL,
  "codeHash" TEXT NOT NULL,
  "usedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MfaRecoveryCode_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "MfaRecoveryCode_codeHash_key" ON "MfaRecoveryCode"("codeHash");
CREATE INDEX "MfaRecoveryCode_credentialId_usedAt_idx"
  ON "MfaRecoveryCode"("credentialId", "usedAt");
ALTER TABLE "MfaRecoveryCode"
  ADD CONSTRAINT "MfaRecoveryCode_credentialId_fkey"
  FOREIGN KEY ("credentialId") REFERENCES "MfaCredential"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

-- Complete indexes already declared in the Prisma models for payment governance.
CREATE INDEX "PaymentPolicy_organizationId_enabled_idx"
  ON "PaymentPolicy"("organizationId", "enabled");
CREATE INDEX "PaymentApproval_approverUserId_createdAt_idx"
  ON "PaymentApproval"("approverUserId", "createdAt");
