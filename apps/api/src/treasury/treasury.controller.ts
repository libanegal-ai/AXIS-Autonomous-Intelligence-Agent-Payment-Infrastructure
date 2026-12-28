import { Controller, Get, Inject, Query, Req, UseGuards } from "@nestjs/common";
import { OrganizationAccessGuard } from "../identity/organization-access.guard";
import { TreasuryService } from "./treasury.service";

type OrgRequest = { organizationContext: { organizationId: string } };

@Controller("treasury")
@UseGuards(OrganizationAccessGuard)
export class TreasuryController {
  constructor(@Inject(TreasuryService) private readonly treasury: TreasuryService) {}

  @Get("summary")
  summary(@Req() req: OrgRequest) {
    return this.treasury.getSummary(req.organizationContext.organizationId);
  }

  @Get("accounts")
  accounts(@Req() req: OrgRequest) {
    return this.treasury.listAccounts(req.organizationContext.organizationId);
  }

  @Get("balances")
  balances(@Req() req: OrgRequest) {
    return this.treasury.listBalances(req.organizationContext.organizationId);
  }

  @Get("journals")
  journals(@Req() req: OrgRequest, @Query("limit") limit?: string) {
    return this.treasury.listJournals(req.organizationContext.organizationId, limit);
  }
}
