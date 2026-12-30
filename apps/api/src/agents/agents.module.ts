import { Module } from "@nestjs/common";
import { AuthModule } from "../identity/auth.module";
import { OrganizationAccessGuard } from "../identity/organization-access.guard";
import { AuditService } from "../identity/audit.service";
import { AgentsController } from "./agents.controller";
import { AgentsService } from "./agents.service";
import { AgentCredentialsService } from "./agent-credentials.service";

@Module({
  imports: [AuthModule],
  controllers: [AgentsController],
  providers: [AgentsService, AgentCredentialsService, AuditService, OrganizationAccessGuard],
})
export class AgentsModule {}
