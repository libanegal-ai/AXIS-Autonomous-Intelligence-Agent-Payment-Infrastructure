import { Module } from "@nestjs/common";
import { AuthModule } from "../identity/auth.module";
import { AuditService } from "../identity/audit.service";
import { PrismaModule } from "../prisma/prisma.module";
import { AgentsController } from "./agents.controller";
import { AgentsService } from "./agents.service";

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [AgentsController],
  providers: [AgentsService, AuditService],
})
export class AgentsModule {}
