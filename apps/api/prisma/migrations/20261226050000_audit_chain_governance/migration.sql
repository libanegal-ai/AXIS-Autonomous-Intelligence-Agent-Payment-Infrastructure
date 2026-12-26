ALTER TABLE "AuditEvent"
  ADD COLUMN "sequence" BIGINT NOT NULL DEFAULT 0,
  ADD COLUMN "previousHash" TEXT NOT NULL DEFAULT 'GENESIS',
  ADD COLUMN "eventHash" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "ipAddress" TEXT,
  ADD COLUMN "userAgent" TEXT;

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

CREATE UNIQUE INDEX "AuditEvent_organizationId_sequence_key"
  ON "AuditEvent"("organizationId", "sequence");
CREATE UNIQUE INDEX "AuditEvent_organizationId_eventHash_key"
  ON "AuditEvent"("organizationId", "eventHash");
