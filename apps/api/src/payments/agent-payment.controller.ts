import { BadRequestException, Body, Controller, Headers, Post, Req, UseGuards } from "@nestjs/common";
import { AgentCredentialGuard } from "../identity/agent-credential.guard";
import { PaymentEngineService } from "./payment-engine.service";

type AgentRequest = {
  agentContext: { organizationId: string; agentId: string; credentialId: string };
};

@Controller("agent-runtime")
@UseGuards(AgentCredentialGuard)
export class AgentPaymentController {
  constructor(private readonly payments: PaymentEngineService) {}

  @Post("payment-intents")
  createIntent(
    @Req() request: AgentRequest,
    @Headers("idempotency-key") idempotencyKey: string,
    @Body() body: { amount?: unknown; assetId?: unknown; recipient?: unknown; memo?: unknown },
  ) {
    if (typeof body?.amount !== "string" || typeof body.assetId !== "string" ||
        typeof body.recipient !== "string" ||
        (body.memo !== undefined && typeof body.memo !== "string")) {
      throw new BadRequestException("amount, assetId and recipient strings are required.");
    }
    const { organizationId, agentId, credentialId } = request.agentContext;
    return this.payments.createIntent(
      { organizationId, agentId, credentialId },
      { agentId, amount: body.amount, assetId: body.assetId, recipient: body.recipient, memo: body.memo as string | undefined },
      idempotencyKey,
    );
  }
}
