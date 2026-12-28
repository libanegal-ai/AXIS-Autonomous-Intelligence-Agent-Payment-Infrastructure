import { Module } from "@nestjs/common";
import { HealthController } from "./health.controller";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./identity/auth.module";
import { PaymentEngineModule } from "./payments/payment-engine.module";

@Module({
  imports: [PrismaModule, AuthModule, PaymentEngineModule],
  controllers: [HealthController],
})
export class AppModule {}
