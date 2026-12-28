import { BadRequestException, Body, Controller, Delete, Get, Param, Post, Req, UseGuards } from "@nestjs/common";
import { MinimumOrganizationRole } from "./organization-role.decorator";
import { OrganizationAccessGuard } from "./organization-access.guard";
import { AgentCredentialService } from "./agent-credential.service";

type HumanRequest = { organizationContext: { organizationId: string; userId: string } };

@Controller("organizations/current/agents/:agentId/credentials")
@UseGuards(OrganizationAccessGuard)
export class AgentCredentialController {
  constructor(private readonly credentials: AgentCredentialService) {}

  @Post()
  @MinimumOrganizationRole("ADMIN")
  issue(
    @Req() request: HumanRequest,
    @Param("agentId") agentId: string,
    @Body() body: { label?: unknown; expiresInDays?: unknown },
  ) {
    if (typeof body?.label !== "string" ||
        (body.expiresInDays !== undefined && typeof body.expiresInDays !== "number")) {
      throw new BadRequestException("A credential label and optional numeric expiresInDays are required.");
    }
    return this.credentials.issue({
      ...request.organizationContext, agentId, label: body.label,
      expiresInDays: body.expiresInDays as number | undefined,
    });
  }

  @Get()
  @MinimumOrganizationRole("ADMIN")
  list(@Req() request: HumanRequest, @Param("agentId") agentId: string) {
    return this.credentials.list(request.organizationContext.organizationId, agentId);
  }

  @Delete(":credentialId")
  @MinimumOrganizationRole("ADMIN")
  revoke(
    @Req() request: HumanRequest,
    @Param("agentId") agentId: string,
    @Param("credentialId") credentialId: string,
  ) {
    return this.credentials.revoke({ ...request.organizationContext, agentId, credentialId });
  }
}
