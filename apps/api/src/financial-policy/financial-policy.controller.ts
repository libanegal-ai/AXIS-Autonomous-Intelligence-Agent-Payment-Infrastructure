import { Body, ConflictException, Controller, Get, Param, Post, Put, Query, Req, UseGuards } from "@nestjs/common";
import { PaymentAuthorizationDecision, PaymentAuthorizationStatus } from "@prisma/client";
import { OrganizationAccessGuard } from "../identity/organization-access.guard";
import { MinimumOrganizationRole } from "../identity/organization-role.decorator";
import { MembershipRole } from "../identity/role-policy";
import { FinancialPolicyService } from "./financial-policy.service";
import { TestnetPaymentReconciliationService } from "./testnet-payment-reconciliation.service";
import { AuditService } from "../identity/audit.service";
import { TestnetPaymentExecutionService } from "./testnet-payment-execution.service";

type PolicyRequest = { organizationContext: { organizationId: string; userId: string; role: MembershipRole } };

const UUID_PARAM_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;

function assertUuid(value: string): string {
  if (!UUID_PARAM_PATTERN.test(value)) {
    throw new ConflictException("Invalid authorization ID.");
  }
  return value;
}

function assertBody(value: unknown): asserts value is Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new ConflictException("A JSON object request body is required.");
  }
}

@Controller("organizations/current")
@UseGuards(OrganizationAccessGuard)
export class FinancialPolicyController {
  constructor(private readonly policies: FinancialPolicyService, private readonly reconciliation: TestnetPaymentReconciliationService, private readonly audit: AuditService, private readonly execution: TestnetPaymentExecutionService) {}

  @Get("audit-events")
  @MinimumOrganizationRole("VIEWER")
  listAuditEvents(@Req() request: PolicyRequest, @Query("take") take?: string, @Query("beforeSequence") beforeSequence?: string) {
    const parsedTake = take === undefined ? 50 : Number(take);
    if (!Number.isInteger(parsedTake) || parsedTake < 1 || parsedTake > 100) {
      throw new ConflictException("take must be an integer from 1 to 100.");
    }
    if (beforeSequence !== undefined && !/^[1-9][0-9]{0,19}$/u.test(beforeSequence)) {
      throw new ConflictException("beforeSequence must be a positive integer.");
    }
    return this.audit.list(
      request.organizationContext.organizationId,
      parsedTake,
      beforeSequence === undefined ? undefined : BigInt(beforeSequence),
    );
  }

  @Get("audit-events/verify")
  @MinimumOrganizationRole("ADMIN")
  verifyAuditChain(@Req() request: PolicyRequest) {
    return this.audit.verify(request.organizationContext.organizationId);
  }

  @Get("payment-policies")
  @MinimumOrganizationRole("ADMIN")
  listPolicies(@Req() request: PolicyRequest) {
    return this.policies.listPolicies(request.organizationContext.organizationId);
  }

  @Put("payment-policies")
  @MinimumOrganizationRole("ADMIN")
  configurePolicy(@Req() request: PolicyRequest, @Body() body: Record<string, unknown>) {
    assertBody(body);
    return this.policies.configurePolicy(request.organizationContext.organizationId, request.organizationContext.userId, {
      agentId: typeof body.agentId === "string" ? body.agentId : undefined,
      assetCode: String(body.assetCode ?? ""), perTransactionLimit: String(body.perTransactionLimit ?? ""),
      dailyLimit: String(body.dailyLimit ?? ""), monthlyLimit: String(body.monthlyLimit ?? ""),
      approvalThreshold: String(body.approvalThreshold ?? ""),
      allowedRecipients: body.allowedRecipients as string[], allowedNetworks: body.allowedNetworks as string[],
    });
  }

  @Get("payment-control")
  @MinimumOrganizationRole("ADMIN")
  getControl(@Req() request: PolicyRequest) {
    return this.policies.getEmergencyControl(request.organizationContext.organizationId);
  }

  @Post("payment-control/freeze")
  @MinimumOrganizationRole("ADMIN")
  freeze(@Req() request: PolicyRequest, @Body() body: Record<string, unknown>) {
    assertBody(body);
    return this.policies.setEmergencyFreeze(request.organizationContext.organizationId, request.organizationContext.userId, true,
      typeof body.reason === "string" ? body.reason : undefined);
  }

  @Post("payment-control/unfreeze")
  @MinimumOrganizationRole("OWNER")
  unfreeze(@Req() request: PolicyRequest) {
    return this.policies.setEmergencyFreeze(request.organizationContext.organizationId, request.organizationContext.userId, false);
  }

  @Get("payment-authorizations")
  @MinimumOrganizationRole("OPERATOR")
  listAuthorizations(@Req() request: PolicyRequest, @Query("status") status?: string) {
    const allowed = Object.values(PaymentAuthorizationStatus) as string[];
    if (status && !allowed.includes(status)) throw new ConflictException("Invalid payment authorization status.");
    return this.policies.listAuthorizations(request.organizationContext.organizationId, status as PaymentAuthorizationStatus | undefined);
  }

  @Post("payment-authorizations")
  @MinimumOrganizationRole("OPERATOR")
  requestPayment(@Req() request: PolicyRequest, @Body() body: Record<string, unknown>) {
    assertBody(body);
    return this.policies.requestAuthorization(request.organizationContext.organizationId, request.organizationContext.userId, {
      agentId: String(body.agentId ?? ""), idempotencyKey: String(body.idempotencyKey ?? ""),
      amount: String(body.amount ?? ""), assetCode: String(body.assetCode ?? "").trim().toUpperCase(),
      network: String(body.network ?? ""), recipient: String(body.recipient ?? ""),
      sourceAddress: String(body.sourceAddress ?? ""),
    });
  }

  @Get("payment-authorizations/:id")
  @MinimumOrganizationRole("OPERATOR")
  getAuthorization(@Req() request: PolicyRequest, @Param("id") id: string) {
    return this.policies.getAuthorization(request.organizationContext.organizationId, assertUuid(id));
  }

  @Post("payment-authorizations/:id/verify-testnet")
  @MinimumOrganizationRole("OPERATOR")
  verifyTestnetPayment(@Req() request: PolicyRequest, @Param("id") id: string, @Body() body: Record<string, unknown>) {
    assertBody(body);
    return this.reconciliation.verify(request.organizationContext.organizationId, request.organizationContext.userId, assertUuid(id),
      typeof body.transactionHash === "string" ? body.transactionHash : "");
  }

  @Post("payment-authorizations/:id/decision")
  @MinimumOrganizationRole("ADMIN")
  decide(@Req() request: PolicyRequest, @Param("id") id: string, @Body() body: Record<string, unknown>) {
    assertBody(body);
    if (body.decision !== "APPROVE" && body.decision !== "REJECT") throw new ConflictException("decision must be APPROVE or REJECT.");
    return this.policies.decide(request.organizationContext.organizationId, request.organizationContext.userId, assertUuid(id),
      body.decision as PaymentAuthorizationDecision, typeof body.reason === "string" ? body.reason : undefined);
  }
}
