import { Module } from "@nestjs/common";
import { HealthController } from "./health.controller";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./identity/auth.module";
import { PaymentEngineModule } from "./payments/payment-engine.module";
import { WalletLinksModule } from "./wallet-links/wallet-links.module";

@Module({
  imports: [PrismaModule, AuthModule, PaymentEngineModule, WalletLinksModule],
  controllers: [HealthController],
})
export class AppModule {}
