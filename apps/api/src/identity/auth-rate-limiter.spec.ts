import assert from "node:assert/strict";
import test from "node:test";
import { HttpException, HttpStatus } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuthRateLimiter } from "./auth-rate-limiter";

function createLimiter() {
  const events = new Map<string, number[]>();
  const prisma = {
    $transaction: async (callback: (tx: any) => Promise<boolean>) =>
      callback({
        $executeRaw: async (_query: TemplateStringsArray, ...values: unknown[]) => {
          if (values.length === 2 && typeof values[0] === "string" && values[1] instanceof Date) {
            const key = values[0];
            const timestamps = events.get(key) ?? [];
            timestamps.push(values[1].getTime());
            events.set(key, timestamps);
          }
          return 1;
        },
        $queryRaw: async (_query: TemplateStringsArray, ...values: unknown[]) => {
          if (values.length === 1) return [];
          const key = values[0] as string;
          const cutoff = (values[1] as Date).getTime();
          return [{ count: BigInt((events.get(key) ?? []).filter((timestamp) => timestamp > cutoff).length) }];
        },
      }),
    $executeRaw: async () => 0,
  } as unknown as PrismaService;
  return new AuthRateLimiter(prisma);
}

test("AuthRateLimiter allows attempts within sliding window and blocks excess", async () => {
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

test("AuthRateLimiter isolates keys independently", async () => {
  const limiter = createLimiter();
  const base = 2_000_000;
  await limiter.consume("mfa:user-a", 1, 60_000, base);
  await assert.rejects(() => limiter.consume("mfa:user-a", 1, 60_000, base + 100));
  await limiter.consume("mfa:user-b", 1, 60_000, base + 100);
});

test("AuthRateLimiter rejects invalid configuration", async () => {
  const limiter = createLimiter();
  await assert.rejects(() => limiter.consume("", 1, 60_000), TypeError);
  await assert.rejects(() => limiter.consume("login:test", 0, 60_000), TypeError);
  await assert.rejects(() => limiter.consume("login:test", 1, 0), TypeError);
});
