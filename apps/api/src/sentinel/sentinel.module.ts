import { Module } from "@nestjs/common";
import { AuditService } from "../identity/audit.service";
import { PrismaModule } from "../prisma/prisma.module";
import { SentinelController } from "./sentinel.controller";
import { SentinelService } from "./sentinel.service";

@Module({
  imports: [PrismaModule],
  controllers: [SentinelController],
  providers: [AuditService, SentinelService],
})
export class SentinelModule {}
