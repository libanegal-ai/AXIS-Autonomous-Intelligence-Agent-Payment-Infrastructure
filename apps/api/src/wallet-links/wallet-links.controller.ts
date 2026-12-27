import { BadRequestException, Body, Controller, Delete, Get, Headers, Inject, Ip, Param, Post, Req, UseGuards } from "@nestjs/common";
import { OrganizationAccessGuard } from "../identity/organization-access.guard";
import { WalletLinksService } from "./wallet-links.service";

type OrgRequest = {
  organizationContext: { userId: string; organizationId: string };
};

@Controller("wallet-links")
@UseGuards(OrganizationAccessGuard)
export class WalletLinksController {
  constructor(@Inject(WalletLinksService) private readonly walletLinks: WalletLinksService) {}

  @Post("challenges")
  createChallenge(
    @Req() req: OrgRequest,
    @Body() body: { publicAddress?: unknown; network?: unknown },
    @Ip() ipAddress?: string,
    @Headers("user-agent") userAgent?: string,
  ) {
    if (typeof body?.publicAddress !== "string" || typeof body?.network !== "string") {
      throw new BadRequestException("publicAddress and network are required.");
    }
    return this.walletLinks.createChallenge({
      ...req.organizationContext, publicAddress: body.publicAddress, network: body.network, ipAddress, userAgent,
    });
  }

  @Post("verify")
  verify(
    @Req() req: OrgRequest,
    @Body() body: { message?: unknown; signature?: unknown },
    @Ip() ipAddress?: string,
    @Headers("user-agent") userAgent?: string,
  ) {
    if (typeof body?.message !== "string" || typeof body?.signature !== "string") {
      throw new BadRequestException("message and signature are required.");
    }
    return this.walletLinks.verifyChallenge({
      ...req.organizationContext, message: body.message, signature: body.signature, ipAddress, userAgent,
    });
  }

  @Get()
  list(@Req() req: OrgRequest) {
    return this.walletLinks.list(req.organizationContext.userId, req.organizationContext.organizationId);
  }

  @Delete(":id")
  revoke(@Req() req: OrgRequest, @Param("id") id: string) {
    return this.walletLinks.revoke(req.organizationContext.userId, req.organizationContext.organizationId, id);
  }
}
