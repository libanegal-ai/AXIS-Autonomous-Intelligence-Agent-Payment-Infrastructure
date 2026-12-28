import { Module } from "@nestjs/common";
import { HealthController } from "./health.controller";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./identity/auth.module";
import { WalletLinksModule } from "./wallet-links/wallet-links.module";
import { PaymentsModule } from "./payments/payments.module";
import { AgentsModule } from "./agents/agents.module";
import { TreasuryModule } from "./treasury/treasury.module";
import { SentinelModule } from "./sentinel/sentinel.module";
import { IntelligenceModule } from "./intelligence/intelligence.module";
import { ConnectModule } from "./connect/connect.module";
import { CommerceModule } from "./commerce/commerce.module";

@Module({
  imports: [PrismaModule, AuthModule, WalletLinksModule, PaymentsModule, AgentsModule, TreasuryModule, SentinelModule, IntelligenceModule, ConnectModule, CommerceModule],
  controllers: [HealthController],
})
export class AppModule {}
