import { Module } from "@nestjs/common";
import { OrganizationAccessGuard } from "../identity/organization-access.guard";
import { AuthModule } from "../identity/auth.module";
import { AuthRateLimiter } from "../identity/auth-rate-limiter";
import { AuditService } from "../identity/audit.service";
import { WalletLinksController } from "./wallet-links.controller";
import { WalletLinksService } from "./wallet-links.service";

@Module({
  imports: [AuthModule],
  controllers: [WalletLinksController],
  providers: [WalletLinksService, OrganizationAccessGuard, AuthRateLimiter, AuditService],
})
export class WalletLinksModule {}
