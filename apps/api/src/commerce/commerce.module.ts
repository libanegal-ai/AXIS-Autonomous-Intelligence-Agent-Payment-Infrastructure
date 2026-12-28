import { Module } from "@nestjs/common";
import { AuthModule } from "../identity/auth.module";
import { AuditService } from "../identity/audit.service";
import { PrismaModule } from "../prisma/prisma.module";
import { CommerceController } from "./commerce.controller";
import { CommerceService } from "./commerce.service";

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [CommerceController],
  providers: [CommerceService, AuditService],
})
export class CommerceModule {}
