import { Controller, Get, Inject, Req, UseGuards } from "@nestjs/common";
import { OrganizationAccessGuard } from "../identity/organization-access.guard";
import { IntelligenceService } from "./intelligence.service";

type OrgRequest = { organizationContext: { organizationId: string } };

@Controller("intelligence")
@UseGuards(OrganizationAccessGuard)
export class IntelligenceController {
  constructor(@Inject(IntelligenceService) private readonly intelligence: IntelligenceService) {}

  @Get("payment-overview")
  paymentOverview(@Req() req: OrgRequest) {
    return this.intelligence.paymentOverview(req.organizationContext.organizationId);
  }
}
