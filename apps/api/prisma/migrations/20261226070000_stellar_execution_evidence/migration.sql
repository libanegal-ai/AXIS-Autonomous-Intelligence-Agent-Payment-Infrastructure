ALTER TABLE "PaymentAuthorizationRequest"
ADD COLUMN "stellarTransactionHash" TEXT,
ADD COLUMN "stellarLedger" INTEGER,
ADD COLUMN "stellarVerifiedAt" TIMESTAMP(3);

CREATE UNIQUE INDEX "PaymentAuthorizationRequest_stellarTransactionHash_key"
ON "PaymentAuthorizationRequest"("stellarTransactionHash");
