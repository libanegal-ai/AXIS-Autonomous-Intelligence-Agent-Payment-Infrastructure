import {
  Body,
  Controller,
  Get,
  Headers,
  Inject,
  Ip,
  Post,
  UnauthorizedException,
} from "@nestjs/common";
import { AuthService } from "./auth.service";

@Controller("auth")
export class AuthController {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}

  @Post("login")
  login(
    @Body() body: { email?: unknown; password?: unknown; totpCode?: unknown; recoveryCode?: unknown },
    @Headers("user-agent") userAgent?: string,
    @Ip() ipAddress?: string,
  ) {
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
  ) {
    if (typeof body?.code !== "string" || !/^\d{6}$/u.test(body.code)) {
      throw new UnauthorizedException("A six-digit MFA code is required.");
    }
    return this.auth.confirmMfa(this.extractBearer(authorization), body.code);
  }

  @Post("mfa/disable")
  async disableMfa(
    @Headers("authorization") authorization: string | undefined,
    @Body() body: { password?: unknown; code?: unknown; recoveryCode?: unknown },
  ) {
    const hasTotp = typeof body?.code === "string";
    const hasRecovery = typeof body?.recoveryCode === "string";
    if (typeof body?.password !== "string" || hasTotp === hasRecovery ||
        (hasTotp && !/^\\d{6}$/u.test(body.code as string)) ||
        (hasRecovery && !/^[A-Fa-f0-9]{32}$/u.test((body.recoveryCode as string).trim()))) {
      throw new UnauthorizedException("Password and one valid MFA factor are required.");
    }
    return this.auth.disableMfa(
      this.extractBearer(authorization), body.password,
      body.code as string | undefined, body.recoveryCode as string | undefined,
    );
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
