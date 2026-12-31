import { Module } from "@nestjs/common";
import { HealthController } from "./health.controller";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./identity/auth.module";
import { FinancialPolicyModule } from "./financial-policy/financial-policy.module";
import { BootstrapModule } from "./bootstrap/bootstrap.module";
import { WalletLinksModule } from "./wallet-links/wallet-links.module";

@Module({
  imports: [PrismaModule, AuthModule, FinancialPolicyModule, BootstrapModule, WalletLinksModule],
  controllers: [HealthController],
})
export class AppModule {}
