import { Module } from "@nestjs/common";
import { HealthController } from "./health.controller";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./identity/auth.module";
import { FinancialPolicyModule } from "./financial-policy/financial-policy.module";
import { AgentsModule } from "./agents/agents.module";

@Module({
  imports: [PrismaModule, AuthModule, AgentsModule, FinancialPolicyModule],
  controllers: [HealthController],
})
export class AppModule {}
