import { Module } from "@nestjs/common";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { OrganizationAccessGuard } from "./organization-access.guard";
import { OrganizationController } from "./organization.controller";
import { AuditService } from "./audit.service";
import { AuditController } from "./audit.controller";

@Module({
  controllers: [AuthController, OrganizationController, AuditController],
  providers: [AuthService, OrganizationAccessGuard, AuditService],
  exports: [AuthService, AuditService, OrganizationAccessGuard],
})
export class AuthModule {}
