CREATE TYPE "CommerceMerchantStatus" AS ENUM ('DRAFT', 'ACTIVE', 'SUSPENDED');
CREATE TYPE "CommerceInvoiceStatus" AS ENUM ('DRAFT', 'ISSUED', 'VOID');

CREATE TABLE "CommerceMerchant" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "displayName" TEXT NOT NULL,
  "publicSlug" TEXT NOT NULL,
  "contactEmail" TEXT,
  "status" "CommerceMerchantStatus" NOT NULL DEFAULT 'DRAFT',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CommerceMerchant_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CommerceMerchant_organizationId_key" ON "CommerceMerchant"("organizationId");
CREATE UNIQUE INDEX "CommerceMerchant_publicSlug_key" ON "CommerceMerchant"("publicSlug");
ALTER TABLE "CommerceMerchant" ADD CONSTRAINT "CommerceMerchant_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "CommerceInvoice" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "invoiceNumber" TEXT NOT NULL,
  "customerReference" TEXT NOT NULL,
  "customerEmail" TEXT,
  "currencyCode" TEXT NOT NULL,
  "totalAmount" DECIMAL(36,18) NOT NULL,
  "lineItems" JSONB NOT NULL,
  "status" "CommerceInvoiceStatus" NOT NULL DEFAULT 'DRAFT',
  "idempotencyKey" TEXT NOT NULL,
  "dueAt" TIMESTAMP(3),
  "issuedAt" TIMESTAMP(3),
  "createdByUserId" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CommerceInvoice_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CommerceInvoice_totalAmount_positive" CHECK ("totalAmount" > 0)
);

CREATE UNIQUE INDEX "CommerceInvoice_organizationId_invoiceNumber_key"
  ON "CommerceInvoice"("organizationId", "invoiceNumber");
CREATE UNIQUE INDEX "CommerceInvoice_organizationId_idempotencyKey_key"
  ON "CommerceInvoice"("organizationId", "idempotencyKey");
CREATE INDEX "CommerceInvoice_organizationId_status_createdAt_idx"
  ON "CommerceInvoice"("organizationId", "status", "createdAt");
ALTER TABLE "CommerceInvoice" ADD CONSTRAINT "CommerceInvoice_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CommerceInvoice" ADD CONSTRAINT "CommerceInvoice_createdByUserId_fkey"
  FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
