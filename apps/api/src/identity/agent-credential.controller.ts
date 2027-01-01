import { Body, ConflictException, Controller, ForbiddenException, Get, Headers, Param, Post, Req, UnauthorizedException, UseGuards } from "@nestjs/common";
import { AgentCredentialService } from "./agent-credential.service";
import { OrganizationAccessGuard } from "./organization-access.guard";
import { MinimumOrganizationRole } from "./organization-role.decorator";
import { FinancialPolicyService } from "../financial-policy/financial-policy.service";

type AdminRequest = { organizationContext: { organizationId: string; userId: string } };
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;

@Controller("organizations/current/agent-credentials")
@UseGuards(OrganizationAccessGuard)
export class AgentCredentialController {
  constructor(private readonly credentials: AgentCredentialService) {}

  @Get()
  @MinimumOrganizationRole("ADMIN")
  list(@Req() request: AdminRequest) {
    return this.credentials.list(request.organizationContext.organizationId);
  }

  @Post()
  @MinimumOrganizationRole("ADMIN")
  issue(@Req() request: AdminRequest, @Body() body: Record<string, unknown>) {
    if (typeof body.agentId !== "string" || !UUID_PATTERN.test(body.agentId) ||
        typeof body.label !== "string" || typeof body.ttlDays !== "number") {
      throw new ConflictException("agentId, label and numeric ttlDays are required.");
    }
    return this.credentials.issue(request.organizationContext.organizationId, request.organizationContext.userId,
      { agentId: body.agentId, label: body.label, ttlDays: body.ttlDays });
  }

  @Post(":id/activate")
  @MinimumOrganizationRole("ADMIN")
  activate(@Req() request: AdminRequest, @Param("id") id: string) {
    if (!UUID_PATTERN.test(id)) throw new ConflictException("Invalid credential ID.");
    return this.credentials.activate(request.organizationContext.organizationId, request.organizationContext.userId, id);
  }

  @Post(":id/revoke")
  @MinimumOrganizationRole("ADMIN")
  revoke(@Req() request: AdminRequest, @Param("id") id: string) {
    if (!UUID_PATTERN.test(id)) throw new ConflictException("Invalid credential ID.");
    return this.credentials.revoke(request.organizationContext.organizationId, request.organizationContext.userId, id);
  }
}

type PaymentIntentBody = {
  idempotencyKey?: unknown;
  amount?: unknown;
  assetCode?: unknown;
  network?: unknown;
  recipient?: unknown;
  sourceAddress?: unknown;
};

@Controller("agent")
export class AgentRuntimeController {
  constructor(private readonly credentials: AgentCredentialService, private readonly policies: FinancialPolicyService) {}

  @Post("payment-intents")
  async createPaymentIntent(
    @Headers("authorization") authorization: string | undefined,
    @Body() body: PaymentIntentBody,
    @Headers("x-organization-id") expectedOrganizationId?: string,
    @Headers("x-agent-id") expectedAgentId?: string,
  ) {
    const match = typeof authorization === "string"
      ? authorization.match(/^Bearer (aionx_ag_[A-Za-z0-9_-]{43})$/u)
      : null;
    if (!match?.[1]) throw new UnauthorizedException("Agent credential authentication required.");
    const credential = await this.credentials.authenticate(match[1]);
    if (expectedOrganizationId && expectedOrganizationId !== credential.organizationId) {
      throw new ForbiddenException("Agent credential does not belong to the selected organization.");
    }
    if (expectedAgentId && expectedAgentId !== credential.agentId) {
      throw new ForbiddenException("Agent credential does not belong to the selected agent.");
    }
    if (typeof body?.idempotencyKey !== "string" || typeof body.amount !== "string" ||
        typeof body.assetCode !== "string" || typeof body.network !== "string" ||
        typeof body.recipient !== "string" || typeof body.sourceAddress !== "string") {
      throw new ConflictException("idempotencyKey, amount, assetCode, network, recipient and sourceAddress are required strings.");
    }
    return this.policies.requestAuthorization(
      credential.organizationId,
      credential.issuedByUserId,
      {
        agentId: credential.agentId,
        idempotencyKey: body.idempotencyKey,
        amount: body.amount,
        assetCode: body.assetCode.trim().toUpperCase(),
        network: body.network,
        recipient: body.recipient,
        sourceAddress: body.sourceAddress,
      },
      credential.agentId,
    );
  }
}
