import {
  Body,
  ConflictException,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { OrganizationAccessGuard } from "../identity/organization-access.guard";
import { MinimumOrganizationRole } from "../identity/organization-role.decorator";
import { WalletLinkService } from "./wallet-link.service";

type AdminRequest = { organizationContext: { organizationId: string; userId: string } };

@Controller("organizations/current")
@UseGuards(OrganizationAccessGuard)
export class WalletLinkController {
  constructor(private readonly walletLinks: WalletLinkService) {}

  @Get("wallets")
  @MinimumOrganizationRole("ADMIN")
  listWallets(@Req() request: AdminRequest) {
    return this.walletLinks.listWallets(request.organizationContext.organizationId);
  }

  @Post("wallet-link-challenges")
  @MinimumOrganizationRole("ADMIN")
  createChallenge(@Req() request: AdminRequest, @Body() body: Record<string, unknown>) {
    if (typeof body.address !== "string" || typeof body.label !== "string" || typeof body.network !== "string") {
      throw new ConflictException("address, label and network are required strings.");
    }
    return this.walletLinks.createChallenge(
      request.organizationContext.organizationId,
      request.organizationContext.userId,
      { address: body.address, label: body.label, network: body.network },
    );
  }

  @Post("wallet-link-challenges/:id/verify")
  @MinimumOrganizationRole("ADMIN")
  verifyChallenge(
    @Req() request: AdminRequest,
    @Param("id") id: string,
    @Body() body: Record<string, unknown>,
  ) {
    if (typeof body.signature !== "string") throw new ConflictException("A base64 SEP-53 signature is required.");
    return this.walletLinks.verifyChallenge(
      request.organizationContext.organizationId,
      request.organizationContext.userId,
      id,
      body.signature,
    );
  }
}
