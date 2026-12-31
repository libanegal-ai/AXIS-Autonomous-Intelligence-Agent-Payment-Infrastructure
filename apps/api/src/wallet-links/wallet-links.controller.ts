import { Body, Controller, Headers, Ip, Post, Req, UseGuards, ConflictException } from "@nestjs/common";
import { OrganizationAccessGuard } from "../identity/organization-access.guard";
import { AuthRateLimiter } from "../identity/auth-rate-limiter";
import { WalletLinksService } from "./wallet-links.service";
import { MinimumOrganizationRole } from "../identity/organization-role.decorator";

type OrganizationRequest = { organizationContext: { organizationId: string; userId: string } };

@Controller("wallet-links")
@UseGuards(OrganizationAccessGuard)
export class WalletLinksController {
  constructor(private readonly wallets: WalletLinksService, private readonly limiter: AuthRateLimiter) {}

  @Post("challenges")
  @MinimumOrganizationRole("ADMIN")
  createChallenge(
    @Req() request: OrganizationRequest,
    @Headers("origin") origin: string | undefined,
    @Ip() ipAddress: string | undefined,
    @Body() body: { address?: unknown; label?: unknown; network?: unknown },
  ) {
    this.limiter.consume("wallet-challenge:" + (ipAddress ?? "unknown"), 10, 15 * 60 * 1000);
    if (typeof body?.address !== "string" || typeof body?.label !== "string" || typeof body?.network !== "string") {
      throw new ConflictException("Wallet address, label and network are required.");
    }
    return this.wallets.createChallenge({
      organizationId: request.organizationContext.organizationId,
      userId: request.organizationContext.userId,
      address: body.address,
      label: body.label,
      network: body.network,
      origin,
    });
  }

  @Post("verify")
  @MinimumOrganizationRole("ADMIN")
  verify(
    @Req() request: OrganizationRequest,
    @Ip() ipAddress: string | undefined,
    @Headers("user-agent") userAgent: string | undefined,
    @Headers("origin") origin: string | undefined,
    @Body() body: { message?: unknown; signature?: unknown },
  ) {
    this.limiter.consume("wallet-verify:" + (ipAddress ?? "unknown"), 10, 15 * 60 * 1000);
    if (typeof body?.message !== "string" || typeof body?.signature !== "string") {
      throw new ConflictException("Signed wallet ownership message and signature are required.");
    }
    return this.wallets.verifyChallenge({
      organizationId: request.organizationContext.organizationId,
      userId: request.organizationContext.userId,
      message: body.message,
      signature: body.signature,
      origin,
      ipAddress,
      userAgent,
    });
  }
}
