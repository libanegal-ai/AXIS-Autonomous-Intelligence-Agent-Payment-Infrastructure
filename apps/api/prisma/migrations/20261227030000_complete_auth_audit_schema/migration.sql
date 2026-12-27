-- Authentication, MFA and audit-chain tables/columns are already created by
-- 20261226030000_add_auth_sessions, 20261226040000_add_mfa_credentials,
-- and 20261226050000_audit_chain_governance.
-- Keep this migration limited to payment-governance indexes missing from the
-- earlier payment migration. IF NOT EXISTS makes it safe on partially aligned schemas.

CREATE INDEX IF NOT EXISTS "PaymentPolicy_organizationId_enabled_idx"
  ON "PaymentPolicy"("organizationId", "enabled");

CREATE INDEX IF NOT EXISTS "PaymentApproval_approverUserId_createdAt_idx"
  ON "PaymentApproval"("approverUserId", "createdAt");
