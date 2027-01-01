import assert from "node:assert/strict";
import test from "node:test";
import { HttpException, HttpStatus, ServiceUnavailableException } from "@nestjs/common";
import { AuthRateLimiter } from "./auth-rate-limiter";
import { PrismaService } from "../prisma/prisma.service";

function createLimiter() {
  const buckets = new Map<string, number>();
  const prisma = {
    $queryRaw: async (_strings: TemplateStringsArray, keyHash: string, windowStart: Date) => {
      const bucket = keyHash + ":" + windowStart.toISOString();
      const count = (buckets.get(bucket) ?? 0) + 1;
      buckets.set(bucket, count);
      return [{ requestCount: count }];
    },
  };
  return new AuthRateLimiter(prisma as unknown as PrismaService);
}

test("AuthRateLimiter persists shared window counts and blocks excess with 429", async () => {
  const limiter = createLimiter();
  const base = 1_000_000;
  for (let i = 0; i < 3; i += 1) {
    await limiter.consume("login:127.0.0.1", 3, 60_000, base + i * 1_000);
  }
  await assert.rejects(
    () => limiter.consume("login:127.0.0.1", 3, 60_000, base + 5_000),
    (error: unknown) => error instanceof HttpException && error.getStatus() === HttpStatus.TOO_MANY_REQUESTS,
  );
  await limiter.consume("login:127.0.0.1", 3, 60_000, base + 65_000);
});

test("AuthRateLimiter isolates hashed caller keys independently", async () => {
  const limiter = createLimiter();
  const base = 2_000_000;
  await limiter.consume("mfa:user-a", 1, 60_000, base);
  await assert.rejects(() => limiter.consume("mfa:user-a", 1, 60_000, base + 100));
  await limiter.consume("mfa:user-b", 1, 60_000, base + 100);
});

test("AuthRateLimiter fails closed when PostgreSQL is unavailable", async () => {
  const prisma = {
    $queryRaw: async () => { throw new Error("database unavailable"); },
  };
  const limiter = new AuthRateLimiter(prisma as unknown as PrismaService);
  await assert.rejects(
    () => limiter.consume("login:127.0.0.1", 1, 60_000),
    ServiceUnavailableException,
  );
});
