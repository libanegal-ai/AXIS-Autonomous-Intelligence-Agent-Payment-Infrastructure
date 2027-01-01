import { createHash } from "node:crypto";
import { HttpException, HttpStatus, Injectable, ServiceUnavailableException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AuthRateLimiter {
  constructor(private readonly prisma: PrismaService) {}

  async consume(key: string, maxAttempts: number, windowMs: number, nowMs = Date.now()): Promise<void> {
    if (
      !key ||
      !Number.isInteger(maxAttempts) ||
      maxAttempts < 1 ||
      !Number.isInteger(windowMs) ||
      windowMs < 1 ||
      windowMs > 24 * 60 * 60 * 1000
    ) {
      throw new Error("Invalid rate-limit configuration.");
    }

    // Persist only a digest of the caller key; raw IPs and credential identifiers are not stored.
    const keyHash = createHash("sha256").update(key, "utf8").digest("hex");
    const windowStart = new Date(Math.floor(nowMs / windowMs) * windowMs);

    let rows: Array<{ requestCount: number }>;
    try {
      rows = await this.prisma.$queryRaw<Array<{ requestCount: number }>>`
        WITH cleanup AS (
          DELETE FROM "wallet_link_rate_limits"
          WHERE "windowStart" < CURRENT_TIMESTAMP - INTERVAL '24 hours'
        )
        INSERT INTO "wallet_link_rate_limits" ("keyHash", "windowStart", "requestCount")
        VALUES (${keyHash}, ${windowStart}, 1)
        ON CONFLICT ("keyHash", "windowStart")
        DO UPDATE SET "requestCount" = "wallet_link_rate_limits"."requestCount" + 1
        RETURNING "requestCount"
      `;
    } catch {
      // Authentication throttling must fail closed when the shared store is unavailable.
      throw new ServiceUnavailableException("Authentication rate limiting is temporarily unavailable.");
    }

    if (!rows[0] || Number(rows[0].requestCount) > maxAttempts) {
      throw new HttpException(
        "Too many requests. Please try again later.",
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }
}
