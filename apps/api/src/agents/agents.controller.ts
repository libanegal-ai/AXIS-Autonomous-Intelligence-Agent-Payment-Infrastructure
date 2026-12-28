import {
  BadRequestException, Body, Controller, Get, Inject, Param, Patch, Post, Req, SetMetadata, UseGuards,
} from "@nestjs/common";
import { OrganizationAccessGuard, MINIMUM_ROLE_KEY } from "../identity/organization-access.guard";
import { AgentsService } from "./agents.service";

type OrgRequest = { organizationContext: { userId: string; organizationId: string } };

@Controller("agents")
@UseGuards(OrganizationAccessGuard)
export class AgentsController {
  constructor(@Inject(AgentsService) private readonly agents: AgentsService) {}

  @Get()
  list(@Req() req: OrgRequest) {
    return this.agents.list(req.organizationContext.organizationId);
  }

  @Post()
  @SetMetadata(MINIMUM_ROLE_KEY, "ADMIN")
  create(@Req() req: OrgRequest, @Body() body: Record<string, unknown>) {
    if (typeof body?.name !== "string" ||
        (body.description !== undefined && typeof body.description !== "string")) {
      throw new BadRequestException("name and optional description are required.");
    }
    return this.agents.create({
      ...req.organizationContext, name: body.name, description: body.description as string | undefined,
    });
  }

  @Get(":agentId/permissions")
  permissions(@Req() req: OrgRequest, @Param("agentId") agentId: string) {
    return this.agents.listPermissions(req.organizationContext.organizationId, agentId);
  }

  @Post(":agentId/permissions")
  @SetMetadata(MINIMUM_ROLE_KEY, "ADMIN")
  grantPermission(@Req() req: OrgRequest, @Param("agentId") agentId: string, @Body() body: Record<string, unknown>) {
    if (body?.resource !== "payments" || body?.action !== "intents:create") {
      throw new BadRequestException("Only the explicitly supported payments:intents:create permission can be granted.");
    }
    return this.agents.grantPermission({ ...req.organizationContext, agentId, resource: "payments", action: "intents:create" });
  }

  @Post(":agentId/permissions/revoke")
  @SetMetadata(MINIMUM_ROLE_KEY, "ADMIN")
  revokePermission(@Req() req: OrgRequest, @Param("agentId") agentId: string, @Body() body: Record<string, unknown>) {
    if (body?.resource !== "payments" || body?.action !== "intents:create") {
      throw new BadRequestException("Only the explicitly supported payments:intents:create permission can be revoked.");
    }
    return this.agents.revokePermission({ ...req.organizationContext, agentId, resource: "payments", action: "intents:create" });
  }

  @Patch(":agentId/status")
  @SetMetadata(MINIMUM_ROLE_KEY, "ADMIN")
  setStatus(@Req() req: OrgRequest, @Param("agentId") agentId: string, @Body() body: Record<string, unknown>) {
    if (body?.status !== "ACTIVE" && body?.status !== "PAUSED" && body?.status !== "REVOKED") {
      throw new BadRequestException("status must be ACTIVE, PAUSED or REVOKED.");
    }
    return this.agents.setStatus({ ...req.organizationContext, agentId, status: body.status });
  }
}
