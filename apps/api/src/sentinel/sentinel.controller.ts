import { Controller, Get, Inject, Query, Req, UseGuards } from "@nestjs/common";
import { OrganizationAccessGuard } from "../identity/organization-access.guard";
import { SentinelService } from "./sentinel.service";

type OrgRequest = { organizationContext: { organizationId: string } };

@Controller("sentinel")
@UseGuards(OrganizationAccessGuard)
export class SentinelController {
  constructor(@Inject(SentinelService) private readonly sentinel: SentinelService) {}

  @Get("audit/events")
  auditEvents(
    @Req() req: OrgRequest,
    @Query("limit") limit?: string,
    @Query("beforeSequence") beforeSequence?: string,
  ) {
    return this.sentinel.listAuditEvents(req.organizationContext.organizationId, limit, beforeSequence);
  }

  @Get("audit/verify")
  verifyAuditChain(@Req() req: OrgRequest) {
    return this.sentinel.verifyAuditChain(req.organizationContext.organizationId);
  }
}
