import {
  BadRequestException, Body, Controller, Get, Headers, Inject, Ip, Param, Post, Req, SetMetadata, UseGuards,
} from "@nestjs/common";
import { OrganizationAccessGuard, MINIMUM_ROLE_KEY } from "../identity/organization-access.guard";
import { PaymentsService } from "./payments.service";

type OrgRequest = { organizationContext: { userId: string; organizationId: string } };

@Controller("payments")
@UseGuards(OrganizationAccessGuard)
export class PaymentsController {
  constructor(@Inject(PaymentsService) private readonly payments: PaymentsService) {}

  @Post("policies")
  @SetMetadata(MINIMUM_ROLE_KEY, "ADMIN")
  setPolicy(@Req() req: OrgRequest, @Body() body: Record<string, unknown>) {
    if (typeof body.assetCode !== "string" || typeof body.maxPerTransaction !== "string" ||
        typeof body.maxDailyTotal !== "string" || typeof body.approvalCount !== "number" || typeof body.enabled !== "boolean") {
      throw new BadRequestException("assetCode, maxPerTransaction, maxDailyTotal, approvalCount and enabled are required.");
    }
    return this.payments.upsertPolicy({
      ...req.organizationContext, assetCode: body.assetCode, maxPerTransaction: body.maxPerTransaction,
      maxDailyTotal: body.maxDailyTotal, approvalCount: body.approvalCount, enabled: body.enabled,
    });
  }

  @Get("policies")
  listPolicies(@Req() req: OrgRequest) {
    return this.payments.listPolicies(req.organizationContext.organizationId);
  }

  @Post("intents")
  @SetMetadata(MINIMUM_ROLE_KEY, "OPERATOR")
  createIntent(
    @Req() req: OrgRequest, @Body() body: Record<string, unknown>, @Ip() ipAddress?: string,
  ) {
    if (typeof body.assetCode !== "string" || typeof body.amount !== "string" ||
        typeof body.destination !== "string" || typeof body.idempotencyKey !== "string" ||
        (body.memo !== undefined && typeof body.memo !== "string") ||
        (body.agentId !== undefined && typeof body.agentId !== "string")) {
      throw new BadRequestException("Invalid payment intent payload.");
    }
    return this.payments.createIntent({
      ...req.organizationContext, assetCode: body.assetCode, amount: body.amount,
      destination: body.destination, idempotencyKey: body.idempotencyKey,
      memo: body.memo as string | undefined, agentId: body.agentId as string | undefined, ipAddress,
    });
  }

  @Get("intents")
  listIntents(@Req() req: OrgRequest) {
    return this.payments.listIntents(req.organizationContext.organizationId);
  }

  @Post("intents/:id/approvals")
  @SetMetadata(MINIMUM_ROLE_KEY, "OPERATOR")
  approve(@Req() req: OrgRequest, @Param("id") intentId: string, @Body() body: Record<string, unknown>) {
    if ((body.decision !== "APPROVE" && body.decision !== "REJECT") ||
        (body.reason !== undefined && typeof body.reason !== "string")) {
      throw new BadRequestException("decision must be APPROVE or REJECT.");
    }
    return this.payments.approve({
      ...req.organizationContext, intentId, decision: body.decision,
      reason: body.reason as string | undefined,
    });
  }

  @Post("intents/:id/submission")
  @SetMetadata(MINIMUM_ROLE_KEY, "OPERATOR")
  recordSubmission(@Req() req: OrgRequest, @Param("id") intentId: string, @Body() body: Record<string, unknown>) {
    if (typeof body.transactionHash !== "string" || typeof body.sourceAddress !== "string") {
      throw new BadRequestException("transactionHash and sourceAddress are required.");
    }
    return this.payments.recordSubmission({
      ...req.organizationContext, intentId, transactionHash: body.transactionHash, sourceAddress: body.sourceAddress,
    });
  }

  @Post("intents/:id/reconcile")
  @SetMetadata(MINIMUM_ROLE_KEY, "OPERATOR")
  reconcile(@Req() req: OrgRequest, @Param("id") intentId: string) {
    return this.payments.reconcile({ ...req.organizationContext, intentId });
  }
}
