CREATE TABLE "wallet_link_rate_limits" (
  "key_hash" VARCHAR(64) NOT NULL,
  "window_start" TIMESTAMPTZ(6) NOT NULL,
  "request_count" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "wallet_link_rate_limits_pkey" PRIMARY KEY ("key_hash", "window_start")
);

CREATE INDEX "wallet_link_rate_limits_window_start_idx"
  ON "wallet_link_rate_limits"("window_start");
