import { Module } from "@nestjs/common";
import { HealthController } from "./health.controller";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./identity/auth.module";
import { WalletLinksModule } from "./wallet-links/wallet-links.module";
import { PaymentsModule } from "./payments/payments.module";
import { AgentsModule } from "./agents/agents.module";

@Module({
  imports: [PrismaModule, AuthModule, WalletLinksModule, PaymentsModule, AgentsModule],
  controllers: [HealthController],
})
export class AppModule {}
