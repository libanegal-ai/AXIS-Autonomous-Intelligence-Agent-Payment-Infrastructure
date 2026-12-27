-- Align PostgreSQL constraint names and referential actions with schema.prisma.
-- Preserve all rows; only foreign-key metadata and index names are changed.

ALTER TABLE "ConnectedWallet"
  RENAME CONSTRAINT "ConnectedWallet_membership_fkey" TO "ConnectedWallet_organizationId_userId_fkey";
ALTER TABLE "WalletLinkChallenge"
  RENAME CONSTRAINT "WalletLinkChallenge_membership_fkey" TO "WalletLinkChallenge_organizationId_userId_fkey";

ALTER TABLE "PaymentApproval"
  DROP CONSTRAINT IF EXISTS "PaymentApproval_intentId_fkey",
  DROP CONSTRAINT IF EXISTS "PaymentApproval_approverUserId_fkey";
ALTER TABLE "PaymentApproval"
  ADD CONSTRAINT "PaymentApproval_intentId_fkey"
    FOREIGN KEY ("intentId") REFERENCES "PaymentIntent"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "PaymentApproval_approverUserId_fkey"
    FOREIGN KEY ("approverUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PaymentExecution"
  DROP CONSTRAINT IF EXISTS "PaymentExecution_intentId_fkey";
ALTER TABLE "PaymentExecution"
  ADD CONSTRAINT "PaymentExecution_intentId_fkey"
    FOREIGN KEY ("intentId") REFERENCES "PaymentIntent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PaymentIntent"
  DROP CONSTRAINT IF EXISTS "PaymentIntent_organizationId_fkey",
  DROP CONSTRAINT IF EXISTS "PaymentIntent_agentId_fkey",
  DROP CONSTRAINT IF EXISTS "PaymentIntent_requestedByUserId_fkey";
ALTER TABLE "PaymentIntent"
  ADD CONSTRAINT "PaymentIntent_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "PaymentIntent_agentId_fkey"
    FOREIGN KEY ("agentId") REFERENCES "Agent"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "PaymentIntent_requestedByUserId_fkey"
    FOREIGN KEY ("requestedByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PaymentPolicy"
  DROP CONSTRAINT IF EXISTS "PaymentPolicy_organizationId_fkey";
ALTER TABLE "PaymentPolicy"
  ADD CONSTRAINT "PaymentPolicy_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER INDEX IF EXISTS "PaymentIntent_org_status_created_idx"
  RENAME TO "PaymentIntent_organizationId_status_createdAt_idx";
ALTER INDEX IF EXISTS "PaymentIntent_agent_idx"
  RENAME TO "PaymentIntent_agentId_idx";
