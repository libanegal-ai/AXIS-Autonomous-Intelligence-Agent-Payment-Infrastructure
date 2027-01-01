import { Controller, ForbiddenException, Get, Headers, UnauthorizedException } from "@nestjs/common";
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

  @Get("wallets")
  async getWallets(
    @Headers("authorization") authorization?: string,
    @Headers("x-organization-id") organizationId?: string,
  ) {
    const token = this.extractBearer(authorization);
    const boundOrganizationId = process.env.FYSTACK_ORGANIZATION_ID?.trim();
    if (!boundOrganizationId || !organizationId || organizationId !== boundOrganizationId) {
      throw new ForbiddenException("Fystack workspace is not enabled for this organization.");
    }
    const memberships = await this.auth.listOrganizations(token);
    const membership = memberships.find((item) => item.id === boundOrganizationId);
    if (!membership || (membership.role !== "OWNER" && membership.role !== "ADMIN")) {
      throw new ForbiddenException("Organization owner or admin access is required.");
    }
    return this.fystack.getWallets();
  }

  private extractBearer(header?: string): string {
    const match = header?.match(/^Bearer ([A-Za-z0-9_-]{40,200})$/u);
    if (!match?.[1]) throw new UnauthorizedException("Authentication required.");
    return match[1];
  }
}
