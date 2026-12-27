import { Module } from "@nestjs/common";
import { AuditService } from "../identity/audit.service";
import { AuthModule } from "../identity/auth.module";
import { PrismaModule } from "../prisma/prisma.module";
import { SentinelController } from "./sentinel.controller";
import { SentinelService } from "./sentinel.service";

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [SentinelController],
  providers: [AuditService, SentinelService],
})
export class SentinelModule {}
