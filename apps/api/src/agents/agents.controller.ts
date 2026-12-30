import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from "@nestjs/common";
import { OrganizationAccessGuard } from "../identity/organization-access.guard";
import { MinimumOrganizationRole } from "../identity/organization-role.decorator";
import { MembershipRole } from "../identity/role-policy";
import { AgentsService } from "./agents.service";
import { AgentCredentialsService } from "./agent-credentials.service";

type AgentRequest = {
  organizationContext: { organizationId: string; userId: string; role: MembershipRole };
};

@Controller("organizations/current/agents")
@UseGuards(OrganizationAccessGuard)
export class AgentsController {
  constructor(private readonly agents: AgentsService, private readonly credentials: AgentCredentialsService) {}

  @Get()
  @MinimumOrganizationRole("VIEWER")
  list(@Req() request: AgentRequest) {
    return this.agents.list(request.organizationContext.organizationId);
  }

  @Post()
  @MinimumOrganizationRole("ADMIN")
  create(@Req() request: AgentRequest, @Body() body: { name?: unknown; description?: unknown; status?: unknown }) {
    const { organizationId, userId } = request.organizationContext;
    return this.agents.create(organizationId, userId, body ?? {});
  }

  @Get(":id/credentials")
  @MinimumOrganizationRole("ADMIN")
  listCredentials(@Req() request: AgentRequest, @Param("id") id: string) {
    return this.credentials.list(request.organizationContext.organizationId, id);
  }

  @Post(":id/credentials")
  @MinimumOrganizationRole("ADMIN")
  issueCredential(@Req() request: AgentRequest, @Param("id") id: string, @Body() body: { name?: unknown; expiresInDays?: unknown }) {
    return this.credentials.issue(request.organizationContext.organizationId, request.organizationContext.userId, id, body ?? {});
  }

  @Post(":id/credentials/:credentialId/revoke")
  @MinimumOrganizationRole("ADMIN")
  revokeCredential(@Req() request: AgentRequest, @Param("id") id: string, @Param("credentialId") credentialId: string) {
    return this.credentials.revoke(request.organizationContext.organizationId, request.organizationContext.userId, id, credentialId);
  }

  @Patch(":id/status")
  @MinimumOrganizationRole("ADMIN")
  setStatus(@Req() request: AgentRequest, @Param("id") id: string, @Body() body: { status?: unknown }) {
    const { organizationId, userId } = request.organizationContext;
    return this.agents.setStatus(organizationId, userId, id, body?.status);
  }
}
