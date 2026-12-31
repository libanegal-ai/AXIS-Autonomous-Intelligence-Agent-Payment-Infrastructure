import { BadRequestException, Body, Controller, Delete, Get, Headers, Ip, Param, Post, Req, UseGuards } from "@nestjs/common";
import { OrganizationAccessGuard } from "./organization-access.guard";
import { WalletLinksService } from "./wallet-links.service";

type OrganizationRequest = {
  organizationContext: { userId: string; organizationId: string };
};

@Controller("wallet-links")
@UseGuards(OrganizationAccessGuard)
export class WalletLinksController {
  constructor(private readonly walletLinks: WalletLinksService) {}

  @Post("challenges")
  createChallenge(
    @Req() request: OrganizationRequest,
    @Body() body: { address?: unknown; publicAddress?: unknown; network?: unknown; label?: unknown },
    @Ip() ipAddress?: string,
    @Headers("user-agent") userAgent?: string,
  ) {
    const address = typeof body?.address === "string" ? body.address : body?.publicAddress;
    if (typeof address !== "string" || typeof body.network !== "string" ||
        (body.label !== undefined && typeof body.label !== "string")) {
      throw new BadRequestException("address and network are required; label must be a string when supplied.");
    }
    return this.walletLinks.createChallenge({
      ...request.organizationContext,
      address,
      network: body.network,
      label: body.label as string | undefined,
      ipAddress,
      userAgent,
    });
  }

  @Post("verify")
  verify(
    @Req() request: OrganizationRequest,
    @Body() body: { message?: unknown; signature?: unknown },
    @Ip() ipAddress?: string,
    @Headers("user-agent") userAgent?: string,
  ) {
    if (typeof body?.message !== "string" || typeof body.signature !== "string") {
      throw new BadRequestException("message and signature are required.");
    }
    return this.walletLinks.verifyChallenge({
      ...request.organizationContext,
      message: body.message,
      signature: body.signature,
      ipAddress,
      userAgent,
    });
  }

  @Get()
  list(@Req() request: OrganizationRequest) {
    return this.walletLinks.list(request.organizationContext.userId, request.organizationContext.organizationId);
  }

  @Delete(":id")
  revoke(@Req() request: OrganizationRequest, @Param("id") id: string) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(id)) {
      throw new BadRequestException("Invalid wallet-link ID.");
    }
    return this.walletLinks.revoke(request.organizationContext.userId, request.organizationContext.organizationId, id);
  }
}
