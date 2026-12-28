-- Bind each payment intent to the exact policy version reviewed by humans.
ALTER TABLE "PaymentPolicy"
  ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1 CHECK ("version" > 0);

ALTER TABLE "PaymentIntent"
  ADD COLUMN "policyVersion" INTEGER NOT NULL DEFAULT 1 CHECK ("policyVersion" > 0);
