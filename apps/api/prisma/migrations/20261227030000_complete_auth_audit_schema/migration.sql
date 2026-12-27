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

CREATE TABLE IF NOT EXISTS "AuditChainHead" (
  "organizationId" UUID NOT NULL,
  "lastSequence" BIGINT NOT NULL DEFAULT 0,
  "lastHash" TEXT,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AuditChainHead_pkey" PRIMARY KEY ("organizationId")
);
DO $
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AuditChainHead_organizationId_fkey') THEN
    ALTER TABLE "AuditChainHead"
      ADD CONSTRAINT "AuditChainHead_organizationId_fkey"
      FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$;

-- Seed an empty genesis head for every existing organization.
INSERT INTO "AuditChainHead" ("organizationId", "lastSequence", "lastHash", "updatedAt")
SELECT "id", 0, NULL, CURRENT_TIMESTAMP
FROM "Organization"
ON CONFLICT ("organizationId") DO NOTHING;

CREATE TABLE IF NOT EXISTS "AuthSession" (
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
CREATE UNIQUE INDEX IF NOT EXISTS "AuthSession_tokenHash_key" ON "AuthSession"("tokenHash");
CREATE INDEX IF NOT EXISTS "AuthSession_userId_expiresAt_idx" ON "AuthSession"("userId", "expiresAt");
CREATE INDEX IF NOT EXISTS "AuthSession_expiresAt_idx" ON "AuthSession"("expiresAt");
DO $
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AuthSession_userId_fkey') THEN
    ALTER TABLE "AuthSession"
      ADD CONSTRAINT "AuthSession_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$;

CREATE TABLE IF NOT EXISTS "MfaCredential" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "encryptedSecret" TEXT NOT NULL,
  "enabledAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MfaCredential_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "MfaCredential_userId_key" ON "MfaCredential"("userId");
DO $
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'MfaCredential_userId_fkey') THEN
    ALTER TABLE "MfaCredential"
      ADD CONSTRAINT "MfaCredential_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$;

CREATE TABLE IF NOT EXISTS "MfaRecoveryCode" (
  "id" UUID NOT NULL,
  "credentialId" UUID NOT NULL,
  "codeHash" TEXT NOT NULL,
  "usedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MfaRecoveryCode_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "MfaRecoveryCode_codeHash_key" ON "MfaRecoveryCode"("codeHash");
CREATE INDEX IF NOT EXISTS "MfaRecoveryCode_credentialId_usedAt_idx"
  ON "MfaRecoveryCode"("credentialId", "usedAt");
DO $
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'MfaRecoveryCode_credentialId_fkey') THEN
    ALTER TABLE "MfaRecoveryCode"
      ADD CONSTRAINT "MfaRecoveryCode_credentialId_fkey"
      FOREIGN KEY ("credentialId") REFERENCES "MfaCredential"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$;

-- Complete indexes already declared in the Prisma models for payment governance.
CREATE INDEX IF NOT EXISTS "PaymentPolicy_organizationId_enabled_idx"
  ON "PaymentPolicy"("organizationId", "enabled");
CREATE INDEX IF NOT EXISTS "PaymentApproval_approverUserId_createdAt_idx"
  ON "PaymentApproval"("approverUserId", "createdAt");
