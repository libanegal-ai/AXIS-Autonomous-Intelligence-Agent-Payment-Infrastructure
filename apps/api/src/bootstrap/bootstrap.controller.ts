import { Body, Controller, Headers, Ip, Post, UnauthorizedException } from "@nestjs/common";
import { timingSafeEqual } from "node:crypto";
import { AuthRateLimiter } from "../identity/auth-rate-limiter";
import { BootstrapService } from "./bootstrap.service";

@Controller("bootstrap")
export class BootstrapController {
  constructor(private readonly bootstrap: BootstrapService, private readonly limiter: AuthRateLimiter) {}

  @Post("owner")
  createFirstOwner(
    @Headers("x-aion-x-bootstrap-secret") suppliedSecret: string | undefined,
    @Headers("user-agent") userAgent: string | undefined,
    @Ip() ipAddress: string | undefined,
    @Body() body: { email?: unknown; password?: unknown; organizationName?: unknown; organizationSlug?: unknown },
  ) {
    this.limiter.consume("bootstrap:" + (ipAddress ?? "unknown"), 5, 15 * 60 * 1000);
    const expected = process.env.AION_X_BOOTSTRAP_SECRET ?? "";
    if (!suppliedSecret || expected.length < 32 || suppliedSecret.length !== expected.length ||
        !timingSafeEqual(Buffer.from(suppliedSecret, "utf8"), Buffer.from(expected, "utf8"))) {
      throw new UnauthorizedException("Invalid bootstrap authorization.");
    }
    if (typeof body?.email !== "string" || typeof body?.password !== "string" ||
        typeof body?.organizationName !== "string" || typeof body?.organizationSlug !== "string") {
      throw new UnauthorizedException("Owner email, password, organization name and slug are required.");
    }
    return this.bootstrap.createFirstOwner({
      email: body.email,
      password: body.password,
      organizationName: body.organizationName,
      organizationSlug: body.organizationSlug,
    }, ipAddress, userAgent);
  }
}
