import { Body, ConflictException, Controller, Post, Req, UseGuards } from "@nestjs/common";
import { AgentCredentialGuard } from "../identity/agent-credential.guard";
import { FinancialPolicyService } from "./financial-policy.service";

type AgentPaymentRequest = {
  agentCredentialContext: { organizationId: string; agentId: string; credentialId: string };
};

@Controller("agent/v1/payment-intents")
@UseGuards(AgentCredentialGuard)
export class AgentPaymentIntentsController {
  constructor(private readonly policies: FinancialPolicyService) {}

  @Post()
  create(@Req() request: AgentPaymentRequest, @Body() body: Record<string, unknown>) {
    if (body.assetCode !== "XLM" || body.network !== "stellar-testnet") {
      throw new ConflictException("Agent payment intents are currently limited to native XLM on Stellar Testnet.");
    }
    const { organizationId, agentId, credentialId } = request.agentCredentialContext;
    return this.policies.requestAuthorizationAsAgent(organizationId, agentId, credentialId, {
      idempotencyKey: String(body.idempotencyKey ?? ""),
      amount: String(body.amount ?? ""),
      assetCode: "XLM",
      network: "stellar-testnet",
      recipient: String(body.recipient ?? ""),
      sourceAddress: String(body.sourceAddress ?? ""),
    });
  }
}
