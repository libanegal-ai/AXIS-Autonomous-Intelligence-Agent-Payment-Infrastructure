ALTER TYPE "PaymentIntentStatus" ADD VALUE IF NOT EXISTS 'SIGNED';

ALTER TABLE "PaymentIntent"
  ADD COLUMN "signedByUserId" UUID,
  ADD COLUMN "signedByWalletAddress" TEXT;

ALTER TABLE "PaymentIntent"
  ADD CONSTRAINT "PaymentIntent_signedByUserId_fkey"
  FOREIGN KEY ("signedByUserId") REFERENCES "User"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "PaymentIntent_signedByUserId_idx"
  ON "PaymentIntent"("signedByUserId");
