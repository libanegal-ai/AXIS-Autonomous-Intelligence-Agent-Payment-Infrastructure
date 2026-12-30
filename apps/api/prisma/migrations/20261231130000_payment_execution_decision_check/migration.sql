-- Keep the original approval invariants while allowing an approved or policy-authorized
-- request to enter the in-flight execution state.
ALTER TABLE "PaymentAuthorizationRequest"
  DROP CONSTRAINT "PaymentAuthorizationRequest_decision_check";

ALTER TABLE "PaymentAuthorizationRequest"
  ADD CONSTRAINT "PaymentAuthorizationRequest_decision_check" CHECK (
    ("status" = 'PENDING_APPROVAL' AND "decision" IS NULL AND "approvedByUserId" IS NULL AND "decidedAt" IS NULL)
    OR ("status" IN ('AUTHORIZED', 'EXECUTING') AND (
      ("decision" IS NULL AND "approvedByUserId" IS NULL AND "decidedAt" IS NULL)
      OR ("decision" = 'APPROVE' AND "approvedByUserId" IS NOT NULL AND "decidedAt" IS NOT NULL)
    ))
    OR ("status" = 'REJECTED' AND "decision" = 'REJECT' AND "approvedByUserId" IS NOT NULL AND "decidedAt" IS NOT NULL)
    OR ("status" IN ('EXECUTED', 'CANCELLED', 'EXPIRED'))
  );
