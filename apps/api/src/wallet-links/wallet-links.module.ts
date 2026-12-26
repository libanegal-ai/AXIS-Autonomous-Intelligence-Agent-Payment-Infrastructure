import { Module } from "@nestjs/common";
import { AuditService } from "../identity/audit.service";
import { OrganizationAccessGuard } from "../identity/organization-access.guard";
import { AuthModule } from "../identity/auth.module";
import { PrismaModule } from "../prisma/prisma.module";
import { WalletLinksController } from "./wallet-links.controller";
import { WalletLinksService } from "./wallet-links.service";

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [WalletLinksController],
  providers: [WalletLinksService, AuditService, OrganizationAccessGuard],
})
export class WalletLinksModule {}
