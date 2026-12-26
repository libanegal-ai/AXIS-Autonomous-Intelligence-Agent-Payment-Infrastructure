import {
  Body,
  Controller,
  Get,
  Headers,
  Ip,
  Post,
  Req,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request } from "express";
import { AuthService } from "./auth.service";

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("login")
  login(
    @Body() body: { email?: unknown; password?: unknown },
    @Headers("user-agent") userAgent?: string,
    @Ip() ipAddress?: string,
  ) {
    if (
      typeof body?.email !== "string" ||
      typeof body?.password !== "string" ||
      body.email.length > 254 ||
      body.password.length < 12 ||
      body.password.length > 1024
    ) {
      throw new UnauthorizedException("Invalid email or password.");
    }
    return this.auth.login({ email: body.email, password: body.password, userAgent, ipAddress });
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
