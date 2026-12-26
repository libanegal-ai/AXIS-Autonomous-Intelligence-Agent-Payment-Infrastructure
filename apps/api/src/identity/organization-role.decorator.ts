import { SetMetadata } from "@nestjs/common";
import { MINIMUM_ROLE_KEY } from "./organization-access.guard";
import { MembershipRole } from "./role-policy";

export const MinimumOrganizationRole = (role: MembershipRole) =>
  SetMetadata(MINIMUM_ROLE_KEY, role);
