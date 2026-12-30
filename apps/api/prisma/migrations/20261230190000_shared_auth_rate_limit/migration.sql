CREATE TABLE "AuthRateLimitAttempt" (
    "id" BIGSERIAL NOT NULL,
    "bucketKey" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuthRateLimitAttempt_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AuthRateLimitAttempt_bucketKey_createdAt_idx"
ON "AuthRateLimitAttempt" ("bucketKey", "createdAt");
