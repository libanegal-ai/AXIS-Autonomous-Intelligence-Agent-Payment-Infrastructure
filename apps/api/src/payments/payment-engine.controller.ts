import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { MinimumOrganizationRole } from "../identity/organization-role.decorator";
import { OrganizationAccessGuard } from "../identity/organization-access.guard";
import { PaymentEngineService } from "./payment-engine.service";

type RequestContext = {
  organizationContext: {
    organizationId: string;
    userId: string;
    role: "OWNER" | "ADMIN" | "OPERATOR" | "VIEWER";
  };
};

@Controller("organizations/current")
@UseGuards(OrganizationAccessGuard)
export class PaymentEngineController {
  constructor(private readonly payments: PaymentEngineService) {}

  @Post("agents/:agentId/payment-policy")
  @MinimumOrganizationRole("ADMIN")
  savePolicy(
    @Req() request: RequestContext,
    @Param("agentId") agentId: string,
    @Body() body: {
      enabled: boolean;
      maxPerTransaction: string;
      dailyLimit: string;
      approvalThreshold: string;
      allowedAssets: string[];
      allowedRecipients: string[];
    },
  ) {
    return this.payments.savePolicy(request.organizationContext, agentId, body);
  }

  @Get("agents/:agentId/payment-policy")
  @MinimumOrganizationRole("VIEWER")
  getPolicy(@Req() request: RequestContext, @Param("agentId") agentId: string) {
    return this.payments.getPolicy(request.organizationContext, agentId);
  }

  @Post("payment-intents")
  @MinimumOrganizationRole("OPERATOR")
  createIntent(
    @Req() request: RequestContext,
    @Headers("idempotency-key") idempotencyKey: string,
    @Body() body: { agentId: string; amount: string; assetId: string; recipient: string; memo?: string },
  ) {
    return this.payments.createIntent(request.organizationContext, body, idempotencyKey);
  }

  @Post("payment-intents/:intentId/signature-reservation")
  @MinimumOrganizationRole("VIEWER")
  reserveSignedTransaction(
    @Req() request: RequestContext,
    @Param("intentId") intentId: string,
    @Body() body: { signedTxXdr?: unknown },
  ) {
    if (typeof body?.signedTxXdr !== "string") {
      throw new BadRequestException("signedTxXdr must be a base64 Stellar transaction envelope.");
    }
    return this.payments.reserveSignedTransaction(request.organizationContext, intentId, body.signedTxXdr);
  }

  @Post("payment-intents/:intentId/reconcile")
  @MinimumOrganizationRole("VIEWER")
  reconcileIntent(@Req() request: RequestContext, @Param("intentId") intentId: string) {
    return this.payments.reconcileIntent(request.organizationContext, intentId);
  }

  @Patch("payment-intents/:intentId/cancel")
  @MinimumOrganizationRole("ADMIN")
  cancelIntent(@Req() request: RequestContext, @Param("intentId") intentId: string) {
    return this.payments.cancelIntent(request.organizationContext, intentId);
  }

  @Get("payment-intents")
  @MinimumOrganizationRole("VIEWER")
  listIntents(@Req() request: RequestContext, @Query("take") take?: string) {
    return this.payments.listIntents(request.organizationContext, take === undefined ? 50 : Number(take));
  }

  @Patch("payment-intents/:intentId/decision")
  @MinimumOrganizationRole("OWNER")
  decideIntent(
    @Req() request: RequestContext,
    @Param("intentId") intentId: string,
    @Body() body: { decision: "APPROVE" | "REJECT" },
  ) {
    if (!body || (body.decision !== "APPROVE" && body.decision !== "REJECT")) {
      throw new BadRequestException("decision must be APPROVE or REJECT.");
    }
    return this.payments.decideIntent(request.organizationContext, intentId, body.decision);
  }
}
