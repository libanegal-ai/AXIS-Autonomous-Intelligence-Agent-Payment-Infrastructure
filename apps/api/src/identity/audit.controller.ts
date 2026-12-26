import {
  Controller,
  Get,
  Query,
  Req,
  UseGuards,
  UnauthorizedException,
} from "@nestjs/common";
import { AuditService } from "./audit.service";
import { OrganizationAccessGuard } from "./organization-access.guard";
import { MinimumOrganizationRole } from "./organization-role.decorator";
import { MembershipRole } from "./role-policy";

type AuditRequest = {
  organizationContext: { organizationId: string };
};

@Controller("organizations/current/audit")
@UseGuards(OrganizationAccessGuard)
@MinimumOrganizationRole("ADMIN")
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  list(
    @Req() request: AuditRequest,
    @Query("limit") limit?: string,
    @Query("before") before?: string,
  ) {
    const parsedLimit = limit === undefined ? 50 : Number(limit);
    if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) {
      throw new UnauthorizedException("limit must be an integer from 1 to 100.");
    }
    let beforeSequence: bigint | undefined;
    if (before !== undefined) {
      if (!/^[1-9]\d{0,18}$/u.test(before)) {
        throw new UnauthorizedException("before must be a positive audit sequence.");
      }
      beforeSequence = BigInt(before);
    }
    return this.audit.list(request.organizationContext.organizationId, parsedLimit, beforeSequence);
  }

  @Get("verify")
  @MinimumOrganizationRole("OWNER")
  verify(@Req() request: AuditRequest) {
    return this.audit.verify(request.organizationContext.organizationId);
  }
}
