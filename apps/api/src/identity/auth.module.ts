import { Module } from "@nestjs/common";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { OrganizationAccessGuard } from "./organization-access.guard";
import { OrganizationController } from "./organization.controller";
import { AuditService } from "./audit.service";
import { AuditController } from "./audit.controller";
import { AuthRateLimiter } from "./auth-rate-limiter";

@Module({
  controllers: [AuthController, OrganizationController, AuditController],
  providers: [AuthService, OrganizationAccessGuard, AuditService, AuthRateLimiter],
  exports: [AuthService, OrganizationAccessGuard, AuditService],
})
export class AuthModule {}
