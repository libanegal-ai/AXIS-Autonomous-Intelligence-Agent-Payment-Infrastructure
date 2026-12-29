import { HttpException, HttpStatus, Injectable } from "@nestjs/common";

type Bucket = {
  attempts: number[];
};

const MAX_BUCKETS = 10_000;

@Injectable()
export class AuthRateLimiter {
  private readonly buckets = new Map<string, Bucket>();

  consume(key: string, maxAttempts: number, windowMs: number, nowMs = Date.now()): void {
    const cutoff = nowMs - windowMs;
    const existing = this.buckets.get(key);
    const active = existing ? existing.attempts.filter((ts) => ts > cutoff) : [];

    if (active.length >= maxAttempts) {
      this.buckets.set(key, { attempts: active });
      throw new HttpException("Too many authentication attempts. Please try again later.", HttpStatus.TOO_MANY_REQUESTS);
    }

    active.push(nowMs);
    this.buckets.set(key, { attempts: active });

    if (this.buckets.size > MAX_BUCKETS) {
      this.prune(cutoff);
    }
  }

  private prune(cutoff: number): void {
    for (const [bucketKey, bucket] of this.buckets.entries()) {
      const remaining = bucket.attempts.filter((ts) => ts > cutoff);
      if (remaining.length === 0) {
        this.buckets.delete(bucketKey);
      } else {
        this.buckets.set(bucketKey, { attempts: remaining });
      }
    }
  }
}
