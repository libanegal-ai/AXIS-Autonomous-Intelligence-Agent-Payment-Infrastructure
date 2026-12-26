DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "AuditEvent") THEN
    RAISE EXCEPTION 'AuditEvent contains legacy rows; run the approved audit-chain backfill before applying this migration.';
  END IF;
END $$;

ALTER TABLE "AuditEvent"
  ADD COLUMN "sequence" BIGINT NOT NULL,
  ADD COLUMN "previousHash" TEXT NOT NULL,
  ADD COLUMN "eventHash" TEXT NOT NULL,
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

ALTER TABLE "AuditEvent"
  DROP CONSTRAINT IF EXISTS "AuditEvent_actorUserId_fkey",
  ADD CONSTRAINT "AuditEvent_actorUserId_fkey"
    FOREIGN KEY ("actorUserId") REFERENCES "User"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "AuditEvent"
  DROP CONSTRAINT IF EXISTS "AuditEvent_actorAgentId_fkey",
  ADD CONSTRAINT "AuditEvent_actorAgentId_fkey"
    FOREIGN KEY ("actorAgentId") REFERENCES "Agent"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE OR REPLACE FUNCTION prevent_audit_event_mutation()
RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'AuditEvent rows are append-only and cannot be updated or deleted.';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "AuditEvent_append_only"
BEFORE UPDATE OR DELETE ON "AuditEvent"
FOR EACH ROW EXECUTE FUNCTION prevent_audit_event_mutation();
