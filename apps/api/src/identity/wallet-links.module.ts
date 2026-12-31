import { Module } from "@nestjs/common";
import { OrganizationAccessGuard } from "./organization-access.guard";
import { AuditService } from "./audit.service";
import { WalletLinksController } from "./wallet-links.controller";
import { WalletLinksService } from "./wallet-links.service";

@Module({
  controllers: [WalletLinksController],
  providers: [WalletLinksService, OrganizationAccessGuard, AuditService],
  exports: [WalletLinksService],
})
export class WalletLinksModule {}
