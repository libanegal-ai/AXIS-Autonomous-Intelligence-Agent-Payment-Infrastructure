import { Module } from "@nestjs/common";
import { AuthModule } from "../identity/auth.module";
import { OrganizationAccessGuard } from "../identity/organization-access.guard";
import { FinancialPolicyController } from "./financial-policy.controller";
import { FinancialPolicyService } from "./financial-policy.service";
import { TestnetPaymentReconciliationService } from "./testnet-payment-reconciliation.service";
import { TestnetPaymentExecutionService, HorizonTestnetEnvelopeSubmitter, TESTNET_ENVELOPE_SUBMITTER } from "./testnet-payment-execution.service";
import { AuditService } from "../identity/audit.service";

@Module({
  imports: [AuthModule],
  controllers: [FinancialPolicyController],
  providers: [FinancialPolicyService, TestnetPaymentReconciliationService, TestnetPaymentExecutionService,
    { provide: TESTNET_ENVELOPE_SUBMITTER, useClass: HorizonTestnetEnvelopeSubmitter }, AuditService, OrganizationAccessGuard],
})
export class FinancialPolicyModule {}
