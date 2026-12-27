import { Module } from "@nestjs/common";
import { AuthModule } from "../identity/auth.module";
import { AuditService } from "../identity/audit.service";
import { PrismaModule } from "../prisma/prisma.module";
import { PaymentsController } from "./payments.controller";
import { PaymentsService } from "./payments.service";

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [PaymentsController],
  providers: [PaymentsService, AuditService],
})
export class PaymentsModule {}
