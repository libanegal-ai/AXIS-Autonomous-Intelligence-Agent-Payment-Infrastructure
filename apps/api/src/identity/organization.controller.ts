import { Controller, Get, Req, UseGuards } from "@nestjs/common";
import { OrganizationAccessGuard } from "./organization-access.guard";
import { MinimumOrganizationRole } from "./organization-role.decorator";
import { MembershipRole } from "./role-policy";

type OrganizationRequest = {
  organizationContext: {
    userId: string;
    organizationId: string;
    role: MembershipRole;
    organizationName: string;
    organizationSlug: string;
  };
};

@Controller("organizations")
@UseGuards(OrganizationAccessGuard)
export class OrganizationController {
  @Get("current")
  @MinimumOrganizationRole("VIEWER")
  current(@Req() request: OrganizationRequest) {
    return request.organizationContext;
  }

  @Get("current/admin")
  @MinimumOrganizationRole("ADMIN")
  adminOnly(@Req() request: OrganizationRequest) {
    return {
      organizationId: request.organizationContext.organizationId,
      organizationName: request.organizationContext.organizationName,
      access: "ADMINISTRATIVE",
    };
  }

  @Get("current/owner")
  @MinimumOrganizationRole("OWNER")
  ownerOnly(@Req() request: OrganizationRequest) {
    return {
      organizationId: request.organizationContext.organizationId,
      access: "OWNER",
    };
  }
}
