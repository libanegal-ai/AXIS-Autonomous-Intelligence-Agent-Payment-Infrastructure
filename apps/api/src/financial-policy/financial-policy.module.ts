import { Module } from "@nestjs/common";
import { AuthModule } from "../identity/auth.module";
import { OrganizationAccessGuard } from "../identity/organization-access.guard";
import { FinancialPolicyController } from "./financial-policy.controller";
import { FinancialPolicyService } from "./financial-policy.service";
import { TestnetPaymentReconciliationService } from "./testnet-payment-reconciliation.service";
import { AuditService } from "../identity/audit.service";
import { AgentCredentialGuard } from "../identity/agent-credential.guard";
import { AgentPaymentIntentsController } from "./agent-payment-intents.controller";
import { TestnetPaymentExecutionService, HorizonTestnetEnvelopeSubmitter, TESTNET_ENVELOPE_SUBMITTER } from "./testnet-payment-execution.service";

@Module({
  imports: [AuthModule],
  controllers: [FinancialPolicyController, AgentPaymentIntentsController],
  providers: [FinancialPolicyService, TestnetPaymentReconciliationService, TestnetPaymentExecutionService, { provide: TESTNET_ENVELOPE_SUBMITTER, useClass: HorizonTestnetEnvelopeSubmitter }, AuditService, OrganizationAccessGuard, AgentCredentialGuard],
})
export class FinancialPolicyModule {}
