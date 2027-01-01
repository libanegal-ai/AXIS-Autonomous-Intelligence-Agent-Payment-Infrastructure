import { Controller, Get, Headers, UnauthorizedException } from "@nestjs/common";
import { AuthService } from "../identity/auth.service";
import { FystackService } from "./fystack.service";

@Controller("fystack")
export class FystackController {
  constructor(
    private readonly fystack: FystackService,
    private readonly auth: AuthService,
  ) {}

  @Get("status")
  async getStatus(@Headers("authorization") authorization?: string) {
    await this.auth.authenticate(this.extractBearer(authorization));
    return this.fystack.getStatus();
  }

  @Get("networks")
  async getNetworks(@Headers("authorization") authorization?: string) {
    await this.auth.authenticate(this.extractBearer(authorization));
    return this.fystack.getNetworks();
  }

  private extractBearer(header?: string): string {
    const match = header?.match(/^Bearer ([A-Za-z0-9_-]{40,200})$/u);
    if (!match?.[1]) throw new UnauthorizedException("Authentication required.");
    return match[1];
  }
}
