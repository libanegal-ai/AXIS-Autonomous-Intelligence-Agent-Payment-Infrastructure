import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from "@nestjs/common";
import { OrganizationAccessGuard } from "../identity/organization-access.guard";
import { MinimumOrganizationRole } from "../identity/organization-role.decorator";
import { MembershipRole } from "../identity/role-policy";
import { AgentsService } from "./agents.service";

type AgentRequest = {
  organizationContext: { organizationId: string; userId: string; role: MembershipRole };
};

@Controller("organizations/current/agents")
@UseGuards(OrganizationAccessGuard)
export class AgentsController {
  constructor(private readonly agents: AgentsService) {}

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

  @Patch(":id/status")
  @MinimumOrganizationRole("ADMIN")
  setStatus(@Req() request: AgentRequest, @Param("id") id: string, @Body() body: { status?: unknown }) {
    const { organizationId, userId } = request.organizationContext;
    return this.agents.setStatus(organizationId, userId, id, body?.status);
  }
}
