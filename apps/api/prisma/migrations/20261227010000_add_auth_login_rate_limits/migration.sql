CREATE TABLE "auth_login_rate_limits" (
  "bucket_hash" VARCHAR(64) NOT NULL,
  "window_start" TIMESTAMPTZ(6) NOT NULL,
  "attempt_count" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "auth_login_rate_limits_pkey" PRIMARY KEY ("bucket_hash", "window_start")
);

CREATE INDEX "auth_login_rate_limits_window_start_idx"
  ON "auth_login_rate_limits"("window_start");
