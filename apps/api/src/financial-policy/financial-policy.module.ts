import { Module } from "@nestjs/common";
import { AuthModule } from "../identity/auth.module";
import { OrganizationAccessGuard } from "../identity/organization-access.guard";
import { FinancialPolicyController } from "./financial-policy.controller";
import { FinancialPolicyService } from "./financial-policy.service";
import { AuditService } from "../identity/audit.service";

@Module({
  imports: [AuthModule],
  controllers: [FinancialPolicyController],
  providers: [FinancialPolicyService, AuditService, OrganizationAccessGuard],
})
export class FinancialPolicyModule {}
