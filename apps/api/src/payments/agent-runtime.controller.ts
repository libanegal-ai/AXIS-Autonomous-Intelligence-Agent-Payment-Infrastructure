import { BadRequestException, Body, Controller, Inject, Post, Req, UseGuards } from "@nestjs/common";
import { AgentRuntimeGuard } from "./agent-runtime.guard";
import { PaymentsService } from "./payments.service";

type AgentRequest = {
  agentContext: { organizationId: string; agentId: string; sponsorUserId: string };
};

@Controller("agent-runtime/agents/:agentId")
@UseGuards(AgentRuntimeGuard)
export class AgentRuntimeController {
  constructor(@Inject(PaymentsService) private readonly payments: PaymentsService) {}

  @Post("payment-intents")
  createPaymentIntent(@Req() req: AgentRequest, @Body() body: Record<string, unknown>) {
    if (typeof body?.assetCode !== "string" || typeof body.amount !== "string" ||
        typeof body.destination !== "string" || typeof body.idempotencyKey !== "string" ||
        (body.memo !== undefined && typeof body.memo !== "string")) {
      throw new BadRequestException("assetCode, amount, destination and idempotencyKey are required.");
    }
    return this.payments.createIntent({
      organizationId: req.agentContext.organizationId,
      userId: req.agentContext.sponsorUserId,
      agentId: req.agentContext.agentId,
      assetCode: body.assetCode, amount: body.amount, destination: body.destination,
      idempotencyKey: body.idempotencyKey, memo: body.memo as string | undefined,
    });
  }
}
