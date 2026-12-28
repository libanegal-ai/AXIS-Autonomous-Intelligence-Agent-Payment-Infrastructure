-- Enforce tenant ownership at the PostgreSQL boundary.
-- This migration intentionally fails if existing rows violate tenant ownership.
-- Run only on the isolated migration-test database first; never auto-repair data.

CREATE UNIQUE INDEX "Agent_organizationId_id_key"
  ON "Agent" ("organizationId", "id");
CREATE UNIQUE INDEX "AgentCredential_organizationId_agentId_id_key"
  ON "AgentCredential" ("organizationId", "agentId", "id");
CREATE UNIQUE INDEX "PaymentPolicy_organizationId_id_key"
  ON "PaymentPolicy" ("organizationId", "id");
CREATE UNIQUE INDEX "PaymentPolicy_organizationId_agentId_key"
  ON "PaymentPolicy" ("organizationId", "agentId");
CREATE UNIQUE INDEX "PaymentPolicy_organizationId_agentId_id_key"
  ON "PaymentPolicy" ("organizationId", "agentId", "id");

-- Replace the pre-existing global agentId uniqueness with tenant-scoped uniqueness.
DROP INDEX IF EXISTS "PaymentPolicy_agentId_key";

ALTER TABLE "AgentCredential"
  ADD CONSTRAINT "AgentCredential_organizationId_agentId_fkey"
  FOREIGN KEY ("organizationId", "agentId")
  REFERENCES "Agent" ("organizationId", "id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "PaymentPolicy"
  ADD CONSTRAINT "PaymentPolicy_organizationId_agentId_fkey"
  FOREIGN KEY ("organizationId", "agentId")
  REFERENCES "Agent" ("organizationId", "id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "PaymentIntent"
  ADD CONSTRAINT "PaymentIntent_organizationId_agentId_fkey"
  FOREIGN KEY ("organizationId", "agentId")
  REFERENCES "Agent" ("organizationId", "id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PaymentIntent"
  ADD CONSTRAINT "PaymentIntent_organizationId_agentId_policyId_fkey"
  FOREIGN KEY ("organizationId", "agentId", "policyId")
  REFERENCES "PaymentPolicy" ("organizationId", "agentId", "id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PaymentIntent"
  ADD CONSTRAINT "PaymentIntent_organizationId_agentId_createdByCredentialId_fkey"
  FOREIGN KEY ("organizationId", "agentId", "createdByCredentialId")
  REFERENCES "AgentCredential" ("organizationId", "agentId", "id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
