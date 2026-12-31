import { Module } from "@nestjs/common";
import { AuthRateLimiter } from "../identity/auth-rate-limiter";
import { AuditService } from "../identity/audit.service";
import { BootstrapController } from "./bootstrap.controller";
import { BootstrapService } from "./bootstrap.service";

@Module({
  controllers: [BootstrapController],
  providers: [BootstrapService, AuthRateLimiter, AuditService],
})
export class BootstrapModule {}
