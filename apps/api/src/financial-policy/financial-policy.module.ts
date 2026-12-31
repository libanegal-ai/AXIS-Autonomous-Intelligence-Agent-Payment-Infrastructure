import { Module } from "@nestjs/common";
import { AuthModule } from "../identity/auth.module";
import { OrganizationAccessGuard } from "../identity/organization-access.guard";
import { FinancialPolicyController } from "./financial-policy.controller";
import { FinancialPolicyService } from "./financial-policy.service";
import { TestnetPaymentReconciliationService } from "./testnet-payment-reconciliation.service";
import { AuditService } from "../identity/audit.service";
import { AgentCredentialService } from "../identity/agent-credential.service";
import { AgentCredentialController, AgentRuntimeController } from "../identity/agent-credential.controller";
import { AuthRateLimiter } from "../identity/auth-rate-limiter";
import { WalletLinkController } from "../wallet/wallet-link.controller";
import { WalletLinkService } from "../wallet/wallet-link.service";

@Module({
  imports: [AuthModule],
  controllers: [FinancialPolicyController, AgentCredentialController, AgentRuntimeController, WalletLinkController],
  providers: [FinancialPolicyService, TestnetPaymentReconciliationService, AuditService, OrganizationAccessGuard, AgentCredentialService, AuthRateLimiter, WalletLinkService],
})
export class FinancialPolicyModule {}
