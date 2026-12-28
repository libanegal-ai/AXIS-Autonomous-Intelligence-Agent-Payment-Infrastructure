ALTER TABLE "PaymentIntent"
  ADD COLUMN "createdByCredentialId" UUID;

ALTER TABLE "PaymentIntent"
  ADD CONSTRAINT "PaymentIntent_createdByCredentialId_fkey"
  FOREIGN KEY ("createdByCredentialId") REFERENCES "AgentCredential"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "PaymentIntent_createdByCredentialId_idx"
  ON "PaymentIntent"("createdByCredentialId");
