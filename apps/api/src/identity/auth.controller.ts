import {
  Body,
  Controller,
  Get,
  Headers,
  Ip,
  Post,
  UnauthorizedException,
} from "@nestjs/common";
import { AuthService } from "./auth.service";
import { AuthRateLimiter } from "./auth-rate-limiter";

const LOGIN_LIMIT_PER_WINDOW = 10;
const MFA_LIMIT_PER_WINDOW = 5;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

@Controller("auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly rateLimiter: AuthRateLimiter,
  ) {}

  @Post("login")
  async login(
    @Body() body: { email?: unknown; password?: unknown; totpCode?: unknown; recoveryCode?: unknown },
    @Headers("user-agent") userAgent?: string,
    @Ip() ipAddress?: string,
  ) {
    await this.rateLimiter.consume(`login:${ipAddress ?? "unknown"}`, LOGIN_LIMIT_PER_WINDOW, RATE_LIMIT_WINDOW_MS);
    if (
      typeof body?.email !== "string" ||
      typeof body?.password !== "string" ||
      body.email.length > 254 ||
      body.password.length < 12 ||
      body.password.length > 1024 ||
      (body.totpCode !== undefined && typeof body.totpCode !== "string") ||
      (body.recoveryCode !== undefined && typeof body.recoveryCode !== "string")
    ) {
      throw new UnauthorizedException("Invalid email or password.");
    }
    return this.auth.login({ email: body.email, password: body.password, totpCode: body.totpCode as string | undefined, recoveryCode: body.recoveryCode as string | undefined, userAgent, ipAddress });
  }



  @Get("organizations")
  async organizations(@Headers("authorization") authorization?: string) {
    return this.auth.listOrganizations(this.extractBearer(authorization));
  }

  @Post("mfa/setup")
  async setupMfa(@Headers("authorization") authorization?: string) {
    return this.auth.startMfa(this.extractBearer(authorization));
  }

  @Post("mfa/confirm")
  async confirmMfa(
    @Headers("authorization") authorization: string | undefined,
    @Body() body: { code?: unknown },
    @Ip() ipAddress?: string,
  ) {
    await this.rateLimiter.consume(`mfa-confirm:${ipAddress ?? "unknown"}`, MFA_LIMIT_PER_WINDOW, RATE_LIMIT_WINDOW_MS);
    if (typeof body?.code !== "string" || !/^\d{6}$/u.test(body.code)) {
      throw new UnauthorizedException("A six-digit MFA code is required.");
    }
    return this.auth.confirmMfa(this.extractBearer(authorization), body.code);
  }

  @Post("mfa/disable")
  async disableMfa(
    @Headers("authorization") authorization: string | undefined,
    @Body() body: { password?: unknown; code?: unknown },
    @Ip() ipAddress?: string,
  ) {
    await this.rateLimiter.consume(`mfa-disable:${ipAddress ?? "unknown"}`, MFA_LIMIT_PER_WINDOW, RATE_LIMIT_WINDOW_MS);
    if (
      typeof body?.password !== "string" ||
      body.password.length === 0 ||
      body.password.length > 1024 ||
      typeof body?.code !== "string" ||
      !/^\d{6}$/u.test(body.code)
    ) {
      throw new UnauthorizedException("Password and a six-digit MFA code are required.");
    }
    return this.auth.disableMfa(this.extractBearer(authorization), body.password, body.code);
  }

  @Get("me")
  async me(@Headers("authorization") authorization?: string) {
    const token = this.extractBearer(authorization);
    return this.auth.authenticate(token);
  }

  @Post("logout")
  async logout(@Headers("authorization") authorization?: string) {
    const token = this.extractBearer(authorization);
    return this.auth.logout(token);
  }

  private extractBearer(header?: string): string {
    const match = header?.match(/^Bearer ([A-Za-z0-9_-]{40,200})$/u);
    if (!match?.[1]) throw new UnauthorizedException("Authentication required.");
    return match[1];
  }
}
