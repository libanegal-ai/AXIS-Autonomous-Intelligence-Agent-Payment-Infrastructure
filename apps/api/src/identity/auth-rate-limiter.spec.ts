import assert from "node:assert/strict";
import test from "node:test";
import { HttpException, HttpStatus } from "@nestjs/common";
import { AuthRateLimiter } from "./auth-rate-limiter";

test("AuthRateLimiter allows attempts within window and blocks excess with 429", () => {
  const limiter = new AuthRateLimiter();
  const base = 1_000_000;
  for (let i = 0; i < 3; i += 1) {
    limiter.consume("login:127.0.0.1", 3, 60_000, base + i * 1_000);
  }
  assert.throws(
    () => limiter.consume("login:127.0.0.1", 3, 60_000, base + 5_000),
    (error: unknown) => error instanceof HttpException && error.getStatus() === HttpStatus.TOO_MANY_REQUESTS,
  );
  // After window expires, requests are allowed again
  limiter.consume("login:127.0.0.1", 3, 60_000, base + 65_000);
});

test("AuthRateLimiter isolates keys independently", () => {
  const limiter = new AuthRateLimiter();
  const base = 2_000_000;
  limiter.consume("mfa:user-a", 1, 60_000, base);
  assert.throws(() => limiter.consume("mfa:user-a", 1, 60_000, base + 100));
  limiter.consume("mfa:user-b", 1, 60_000, base + 100);
});
