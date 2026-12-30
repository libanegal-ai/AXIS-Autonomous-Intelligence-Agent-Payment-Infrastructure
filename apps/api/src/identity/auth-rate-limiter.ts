import { HttpException, HttpStatus, Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

type CountRow = { count: bigint | number };

const CLEANUP_INTERVAL = 100;
const RETENTION_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class AuthRateLimiter {
  private operationsSinceCleanup = 0;

  constructor(private readonly prisma: PrismaService) {}

  async consume(key: string, maxAttempts: number, windowMs: number, nowMs = Date.now()): Promise<void> {
    if (!key || !Number.isSafeInteger(maxAttempts) || maxAttempts < 1 || !Number.isSafeInteger(windowMs) || windowMs < 1) {
      throw new TypeError("A valid rate-limit key, attempt limit and window are required.");
    }

    const allowed = await this.prisma.$transaction(async (tx) => {
      // Serialize attempts for this key across all API instances before counting.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key}, 0))`;
      const rows = await tx.$queryRaw<CountRow[]>`
        SELECT COUNT(*)::bigint AS count
        FROM "AuthRateLimitAttempt"
        WHERE "bucketKey" = ${key}
          AND "createdAt" > ${new Date(nowMs - windowMs)}
      `;
      const count = Number(rows[0]?.count ?? 0);
      if (count >= maxAttempts) return false;

      await tx.$executeRaw`
        INSERT INTO "AuthRateLimitAttempt" ("bucketKey", "createdAt")
        VALUES (${key}, ${new Date(nowMs)})
      `;
      return true;
    });

    if (!allowed) {
      throw new HttpException("Too many authentication attempts. Please try again later.", HttpStatus.TOO_MANY_REQUESTS);
    }

    this.operationsSinceCleanup += 1;
    if (this.operationsSinceCleanup >= CLEANUP_INTERVAL) {
      this.operationsSinceCleanup = 0;
      await this.prisma.$executeRaw`
        DELETE FROM "AuthRateLimitAttempt"
        WHERE "createdAt" < ${new Date(nowMs - RETENTION_MS)}
      `;
    }
  }
}
