-- Align the payment tables' PostgreSQL types/defaults with schema.prisma.
-- Earlier hand-authored payment migrations used timestamptz and database UUID defaults;
-- Prisma DateTime defaults here are timestamp(3) without time zone, and uuid() is client-side.

ALTER TABLE "PaymentPolicy"
  ALTER COLUMN "id" DROP DEFAULT,
  ALTER COLUMN "createdAt" TYPE TIMESTAMP(3) USING "createdAt" AT TIME ZONE 'UTC',
  ALTER COLUMN "updatedAt" TYPE TIMESTAMP(3) USING "updatedAt" AT TIME ZONE 'UTC',
  ALTER COLUMN "updatedAt" DROP DEFAULT;

ALTER TABLE "PaymentIntent"
  ALTER COLUMN "id" DROP DEFAULT,
  ALTER COLUMN "expiresAt" TYPE TIMESTAMP(3) USING "expiresAt" AT TIME ZONE 'UTC',
  ALTER COLUMN "createdAt" TYPE TIMESTAMP(3) USING "createdAt" AT TIME ZONE 'UTC',
  ALTER COLUMN "updatedAt" TYPE TIMESTAMP(3) USING "updatedAt" AT TIME ZONE 'UTC',
  ALTER COLUMN "updatedAt" DROP DEFAULT;

ALTER TABLE "PaymentApproval"
  ALTER COLUMN "id" DROP DEFAULT,
  ALTER COLUMN "createdAt" TYPE TIMESTAMP(3) USING "createdAt" AT TIME ZONE 'UTC';

ALTER TABLE "PaymentExecution"
  ALTER COLUMN "id" DROP DEFAULT,
  ALTER COLUMN "submittedAt" TYPE TIMESTAMP(3) USING "submittedAt" AT TIME ZONE 'UTC',
  ALTER COLUMN "verifiedAt" TYPE TIMESTAMP(3) USING "verifiedAt" AT TIME ZONE 'UTC',
  ALTER COLUMN "createdAt" TYPE TIMESTAMP(3) USING "createdAt" AT TIME ZONE 'UTC';
