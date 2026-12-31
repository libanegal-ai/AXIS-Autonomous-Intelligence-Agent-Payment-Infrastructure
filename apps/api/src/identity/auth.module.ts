import { Module } from "@nestjs/common";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { OrganizationAccessGuard } from "./organization-access.guard";
import { OrganizationController } from "./organization.controller";
import { AuditService } from "./audit.service";
import { AuditController } from "./audit.controller";
import { AuthRateLimiter } from "./auth-rate-limiter";
import { WalletLinksController } from "./wallet-links.controller";
import { WalletLinksService } from "./wallet-links.service";

@Module({
  controllers: [AuthController, OrganizationController, AuditController, WalletLinksController],
  providers: [AuthService, OrganizationAccessGuard, AuditService, AuthRateLimiter, WalletLinksService],
  exports: [AuthService, OrganizationAccessGuard, AuditService],
})
export class AuthModule {}
