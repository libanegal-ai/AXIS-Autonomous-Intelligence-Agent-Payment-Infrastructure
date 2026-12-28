import { Module } from "@nestjs/common";
import { AuthModule } from "../identity/auth.module";
import { PrismaModule } from "../prisma/prisma.module";
import { PaymentEngineController } from "./payment-engine.controller";
import { AgentPaymentController } from "./agent-payment.controller";
import { AgentCredentialController } from "../identity/agent-credential.controller";
import { AgentCredentialService } from "../identity/agent-credential.service";
import { AgentCredentialGuard } from "../identity/agent-credential.guard";
import { PaymentEngineService } from "./payment-engine.service";
import { StellarHorizonService } from "./stellar-horizon.service";

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [PaymentEngineController, AgentPaymentController, AgentCredentialController],
  providers: [PaymentEngineService, StellarHorizonService, AgentCredentialService, AgentCredentialGuard],
})
export class PaymentEngineModule {}
