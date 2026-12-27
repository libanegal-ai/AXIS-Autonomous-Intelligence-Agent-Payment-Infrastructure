import { Module } from "@nestjs/common";
import { AuthModule } from "../identity/auth.module";
import { AuditService } from "../identity/audit.service";
import { PrismaModule } from "../prisma/prisma.module";
import { PaymentsController } from "./payments.controller";
import { PaymentsService } from "./payments.service";
import { AgentCredentialsService } from "./agent-credentials.service";
import { AgentRuntimeGuard } from "./agent-runtime.guard";
import { AgentCredentialsController } from "./agent-credentials.controller";
import { AgentRuntimeController } from "./agent-runtime.controller";

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [PaymentsController, AgentCredentialsController, AgentRuntimeController],
  providers: [PaymentsService, AuditService, AgentCredentialsService, AgentRuntimeGuard],
})
export class PaymentsModule {}
