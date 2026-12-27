import {
  BadRequestException, Body, Controller, Delete, Get, Inject, Param, Post, Req, SetMetadata, UseGuards,
} from "@nestjs/common";
import { OrganizationAccessGuard, MINIMUM_ROLE_KEY } from "../identity/organization-access.guard";
import { AgentCredentialsService } from "./agent-credentials.service";

type OrgRequest = { organizationContext: { userId: string; organizationId: string } };

@Controller("agents/:agentId/credentials")
@UseGuards(OrganizationAccessGuard)
@SetMetadata(MINIMUM_ROLE_KEY, "ADMIN")
export class AgentCredentialsController {
  constructor(@Inject(AgentCredentialsService) private readonly credentials: AgentCredentialsService) {}

  @Post()
  issue(@Req() req: OrgRequest, @Param("agentId") agentId: string, @Body() body: Record<string, unknown>) {
    if (typeof body?.label !== "string" ||
        (body.expiresInDays !== undefined && typeof body.expiresInDays !== "number")) {
      throw new BadRequestException("A label and optional numeric expiresInDays are required.");
    }
    return this.credentials.issue({
      ...req.organizationContext, agentId, label: body.label,
      expiresInDays: body.expiresInDays as number | undefined,
    });
  }

  @Get()
  list(@Req() req: OrgRequest, @Param("agentId") agentId: string) {
    return this.credentials.list(req.organizationContext.organizationId, agentId);
  }

  @Delete(":credentialId")
  revoke(@Req() req: OrgRequest, @Param("agentId") agentId: string, @Param("credentialId") credentialId: string) {
    return this.credentials.revoke({ ...req.organizationContext, agentId, credentialId });
  }
}
