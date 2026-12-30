import { ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PaymentAuthorizationDecision, PaymentAuthorizationStatus, Prisma } from "@prisma/client";
import { StrKey } from "@stellar/stellar-sdk";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../identity/audit.service";
import { evaluatePaymentPolicy } from "./policy-engine";

type ConfigurePolicyInput = {
  agentId?: string; assetCode: string; perTransactionLimit: string; dailyLimit: string;
  monthlyLimit: string; approvalThreshold: string; allowedRecipients: string[]; allowedNetworks: string[];
};
type RequestPaymentInput = { agentId: string; idempotencyKey: string; amount: string; assetCode: string; network: string; recipient: string; sourceAddress: string };
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;

function decimal(value: string, field: string, allowZero = false): Prisma.Decimal {
  if (typeof value !== "string" || !/^(?:0|[1-9]\d{0,17})(?:\.\d{1,7})?$/u.test(value)) throw new ConflictException(field + " must be a valid decimal string with up to 7 decimal places.");
  const result = new Prisma.Decimal(value);
  if (allowZero ? result.lt(0) : result.lte(0)) throw new ConflictException(field + " is outside the permitted range.");
  return result;
}
function sameIntent(
  existing: {
    agentId: string; amount: Prisma.Decimal; assetCode: string; network: string;
    recipient: string; sourceAddress: string | null; requestedByUserId: string | null; requestedByAgentId: string | null; requestedByCredentialId: string | null;
  },
  input: RequestPaymentInput,
  actor: { userId?: string; agentId?: string; credentialId?: string },
): boolean {
  return existing.agentId === input.agentId && existing.amount.eq(input.amount) &&
    existing.assetCode === input.assetCode && existing.network === input.network &&
    existing.recipient === input.recipient && existing.sourceAddress === input.sourceAddress &&
    existing.requestedByUserId === (actor.userId ?? null) &&
    existing.requestedByAgentId === (actor.agentId ?? null) &&
    existing.requestedByCredentialId === (actor.credentialId ?? null);
}

@Injectable()
export class FinancialPolicyService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  async configurePolicy(organizationId: string, actorUserId: string, input: ConfigurePolicyInput) {
    const assetCode = input.assetCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{2,12}$/u.test(assetCode)) throw new ConflictException("Invalid asset code.");
    const perTransactionLimit = decimal(input.perTransactionLimit, "perTransactionLimit");
    const dailyLimit = decimal(input.dailyLimit, "dailyLimit");
    const monthlyLimit = decimal(input.monthlyLimit, "monthlyLimit");
    const approvalThreshold = decimal(input.approvalThreshold, "approvalThreshold", true);
    if (dailyLimit.lt(perTransactionLimit) || monthlyLimit.lt(dailyLimit)) throw new ConflictException("Limits must satisfy per-transaction <= daily <= monthly.");
    if (!Array.isArray(input.allowedRecipients) || input.allowedRecipients.length < 1 || input.allowedRecipients.length > 500 ||
        input.allowedRecipients.some((x) => typeof x !== "string" || x.length < 3 || x.length > 256)) {
      throw new ConflictException("Provide 1-500 valid recipient allowlist entries.");
    }
    if (!Array.isArray(input.allowedNetworks) || input.allowedNetworks.length < 1 || input.allowedNetworks.length > 20 ||
        input.allowedNetworks.some((x) => typeof x !== "string" || !/^[A-Za-z0-9_-]{2,40}$/u.test(x))) {
      throw new ConflictException("Provide 1-20 valid network allowlist entries.");
    }
    if (input.agentId && !UUID_PATTERN.test(input.agentId)) throw new ConflictException("Invalid agent ID.");
    if (input.agentId) {
      const agent = await this.prisma.agent.findFirst({ where: { id: input.agentId, organizationId }, select: { id: true } });
      if (!agent) throw new NotFoundException("Agent not found in this organization.");
    }
    const scopeKey = input.agentId ? "AGENT:" + input.agentId : "ORG";
    const policy = await this.prisma.$transaction(async (tx) => {
      const upserted = await tx.agentSpendingPolicy.upsert({
        where: { organizationId_scopeKey_assetCode: { organizationId, scopeKey, assetCode } },
        create: { organizationId, agentId: input.agentId, scopeKey, assetCode, perTransactionLimit, dailyLimit, monthlyLimit, approvalThreshold,
          allowedRecipients: [...new Set(input.allowedRecipients)], allowedNetworks: [...new Set(input.allowedNetworks)] },
        update: { agentId: input.agentId, perTransactionLimit, dailyLimit, monthlyLimit, approvalThreshold,
          allowedRecipients: [...new Set(input.allowedRecipients)], allowedNetworks: [...new Set(input.allowedNetworks)], enabled: true },
      });
      await this.audit.recordInTransaction(tx, { organizationId, actorUserId, action: "PAYMENT_POLICY_CONFIGURED",
        resourceType: "AGENT_SPENDING_POLICY", resourceId: upserted.id, metadata: { assetCode, scopeKey } });
      return upserted;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return policy;
  }

  async listPolicies(organizationId: string) {
    return this.prisma.agentSpendingPolicy.findMany({ where: { organizationId }, orderBy: [{ assetCode: "asc" }, { scopeKey: "asc" }] });
  }

  async requestAuthorization(organizationId: string, actorUserId: string, input: RequestPaymentInput) {
    return this.createAuthorization(organizationId, { userId: actorUserId }, input);
  }

  async requestAuthorizationAsAgent(
    organizationId: string,
    agentId: string,
    credentialId: string,
    input: Omit<RequestPaymentInput, "agentId">,
  ) {
    return this.createAuthorization(organizationId, { agentId, credentialId }, { ...input, agentId });
  }

  private async createAuthorization(
    organizationId: string,
    actor: { userId?: string; agentId?: string; credentialId?: string },
    input: RequestPaymentInput,
  ) {
    if (!UUID_PATTERN.test(input.agentId)) throw new ConflictException("Invalid agent ID.");
    if (!/^[A-Za-z0-9:_-]{12,128}$/u.test(input.idempotencyKey)) throw new ConflictException("A 12-128 character idempotency key is required.");
    if (!/^[A-Z0-9]{2,12}$/u.test(input.assetCode) || !/^[A-Za-z0-9_-]{2,40}$/u.test(input.network) ||
        !StrKey.isValidEd25519PublicKey(input.recipient) || !StrKey.isValidEd25519PublicKey(input.sourceAddress)) {
      throw new ConflictException("Invalid asset, network, source or recipient Stellar address.");
    }
    const amount = decimal(input.amount, "amount");
    const existing = await this.prisma.paymentAuthorizationRequest.findUnique({
      where: { organizationId_idempotencyKey: { organizationId, idempotencyKey: input.idempotencyKey } },
    });
    if (existing) {
      if (!sameIntent(existing, input, actor)) throw new ConflictException("Idempotency key reused for a different payment intent or requester.");
      return existing;
    }

    let created: Awaited<ReturnType<typeof this.prisma.paymentAuthorizationRequest.create>> | undefined;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        created = await this.prisma.$transaction(async (tx) => {
          const now = new Date();
          const agent = await tx.agent.findFirst({
            where: { id: input.agentId, organizationId, status: "ACTIVE" },
            select: { id: true },
          });
          if (!agent) throw new ForbiddenException("Agent is not active in this organization.");

          if (actor.agentId) {
            if (!actor.credentialId || actor.agentId !== input.agentId) throw new ForbiddenException("Agent credential scope mismatch.");
            const credential = await tx.agentCredential.findFirst({
              where: {
                id: actor.credentialId, organizationId, agentId: actor.agentId,
                revokedAt: null, expiresAt: { gt: now },
              },
              select: { id: true },
            });
            if (!credential) throw new ForbiddenException("Agent credential is no longer active.");
            await tx.agentCredential.update({ where: { id: credential.id }, data: { lastUsedAt: now } });
          }

          const control = await tx.organizationPaymentControl.findUnique({ where: { organizationId } });
          if (control?.frozen) throw new ForbiddenException("Emergency payment freeze is active.");
          const policy = await tx.agentSpendingPolicy.findUnique({
            where: { organizationId_scopeKey_assetCode: { organizationId, scopeKey: "AGENT:" + input.agentId, assetCode: input.assetCode } },
          }) ?? await tx.agentSpendingPolicy.findUnique({
            where: { organizationId_scopeKey_assetCode: { organizationId, scopeKey: "ORG", assetCode: input.assetCode } },
          });
          if (!policy || !policy.enabled) throw new ForbiddenException("No enabled spending policy covers this agent and asset.");

          const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
          const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
          const usageWhere = { organizationId, ...(policy.agentId ? { agentId: input.agentId } : {}), assetCode: input.assetCode, OR: [
            { status: { in: ["EXECUTED", "EXECUTING"] as PaymentAuthorizationStatus[] } },
            { status: { in: ["PENDING_APPROVAL", "AUTHORIZED"] as PaymentAuthorizationStatus[] }, expiresAt: { gt: now } },
          ] };
          const [daily, monthly] = await Promise.all([
            tx.paymentAuthorizationRequest.aggregate({ where: { ...usageWhere, createdAt: { gte: dayStart } }, _sum: { amount: true } }),
            tx.paymentAuthorizationRequest.aggregate({ where: { ...usageWhere, createdAt: { gte: monthStart } }, _sum: { amount: true } }),
          ]);
          const evaluation = evaluatePaymentPolicy({
            amount: amount.toFixed(), perTransactionLimit: policy.perTransactionLimit.toFixed(),
            dailyUsed: (daily._sum.amount ?? new Prisma.Decimal(0)).toFixed(), dailyLimit: policy.dailyLimit.toFixed(),
            monthlyUsed: (monthly._sum.amount ?? new Prisma.Decimal(0)).toFixed(), monthlyLimit: policy.monthlyLimit.toFixed(),
            approvalThreshold: policy.approvalThreshold.toFixed(), recipient: input.recipient,
            allowedRecipients: policy.allowedRecipients, network: input.network, allowedNetworks: policy.allowedNetworks,
          });
          if (!evaluation.allowed) throw new ForbiddenException(evaluation.reason);
          const status: PaymentAuthorizationStatus = evaluation.requiresApproval ? "PENDING_APPROVAL" : "AUTHORIZED";
          const createdRequest = await tx.paymentAuthorizationRequest.create({
            data: {
              organizationId, agentId: input.agentId, policyId: policy.id,
              requestedByUserId: actor.userId ?? null,
              requestedByAgentId: actor.agentId ?? null,
              requestedByCredentialId: actor.credentialId ?? null,
              idempotencyKey: input.idempotencyKey, amount, assetCode: input.assetCode, network: input.network,
              recipient: input.recipient, sourceAddress: input.sourceAddress, status,
              expiresAt: new Date(now.getTime() + 15 * 60 * 1000),
            },
          });
          await this.audit.recordInTransaction(tx, {
            organizationId, actorUserId: actor.userId, actorAgentId: actor.agentId,
            action: createdRequest.status === "AUTHORIZED" ? "PAYMENT_AUTHORIZED" : "PAYMENT_APPROVAL_REQUIRED",
            resourceType: "PAYMENT_AUTHORIZATION", resourceId: createdRequest.id,
            metadata: {
              agentId: createdRequest.agentId, credentialId: actor.credentialId ?? null, requesterType: actor.agentId ? "AGENT" : "USER",
              amount: createdRequest.amount.toFixed(), assetCode: createdRequest.assetCode,
              network: createdRequest.network, status: createdRequest.status,
            },
          });
          return createdRequest;
        }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
        break;
      } catch (error) {
        const code = (error as { code?: string }).code;
        if (code === "P2002") {
          const duplicate = await this.prisma.paymentAuthorizationRequest.findUnique({
            where: { organizationId_idempotencyKey: { organizationId, idempotencyKey: input.idempotencyKey } },
          });
          if (duplicate) {
            if (!sameIntent(duplicate, input, actor)) throw new ConflictException("Idempotency key reused for a different payment intent or requester.");
            return duplicate;
          }
        }
        if (code !== "P2034" && code !== "P2002") throw error;
        if (attempt === 2) throw error;
      }
    }
    if (!created) throw new ConflictException("Could not reserve payment; retry with the same idempotency key.");
    return created;
  }

  async decide(organizationId: string, actorUserId: string, requestId: string, decision: PaymentAuthorizationDecision, reason?: string) {
    const result = await this.prisma.$transaction(async (tx) => {
      const request = await tx.paymentAuthorizationRequest.findFirst({ where: { id: requestId, organizationId } });
      if (!request) throw new NotFoundException("Payment authorization request not found.");
      if (request.status !== "PENDING_APPROVAL") throw new ConflictException("Request is no longer awaiting approval.");
      if (request.expiresAt <= new Date()) {
        await tx.paymentAuthorizationRequest.update({ where: { id: request.id }, data: { status: "EXPIRED" } });
        return { expired: true as const };
      }
      if (request.requestedByUserId === actorUserId) throw new ForbiddenException("Requester cannot approve their own payment.");
      if (request.requestedByAgentId) {
        if (!request.requestedByCredentialId) {
          throw new ForbiddenException("Agent-originated request lacks credential provenance; approval is blocked.");
        }
        const originatingCredential = await tx.agentCredential.findFirst({
          where: { id: request.requestedByCredentialId, organizationId, agentId: request.requestedByAgentId },
          select: { createdByUserId: true },
        });
        if (!originatingCredential) {
          throw new ForbiddenException("Originating agent credential is unavailable; approval is blocked.");
        }
        if (originatingCredential.createdByUserId === actorUserId) {
          throw new ForbiddenException("The human who issued the originating agent credential cannot approve its payment intent.");
        }
      }

      if (decision === "APPROVE") {
        const control = await tx.organizationPaymentControl.findUnique({ where: { organizationId } });
        if (control?.frozen) throw new ForbiddenException("Emergency payment freeze is active; approval is blocked.");
        const agent = await tx.agent.findFirst({ where: { id: request.agentId, organizationId, status: "ACTIVE" }, select: { id: true } });
        if (!agent) throw new ForbiddenException("Agent is no longer active in this organization.");
        const policy = await tx.agentSpendingPolicy.findFirst({ where: { id: request.policyId, organizationId, enabled: true } });
        if (!policy) throw new ForbiddenException("The spending policy is no longer active.");

        const now = new Date();
        const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
        const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
        const usageWhere = {
          organizationId, ...(policy.agentId ? { agentId: request.agentId } : {}),
          assetCode: request.assetCode, id: { not: request.id },
          OR: [
            { status: { in: ["EXECUTED", "EXECUTING"] as PaymentAuthorizationStatus[] } },
            { status: { in: ["PENDING_APPROVAL", "AUTHORIZED"] as PaymentAuthorizationStatus[] }, expiresAt: { gt: now } },
          ],
        };
        const [daily, monthly] = await Promise.all([
          tx.paymentAuthorizationRequest.aggregate({ where: { ...usageWhere, createdAt: { gte: dayStart } }, _sum: { amount: true } }),
          tx.paymentAuthorizationRequest.aggregate({ where: { ...usageWhere, createdAt: { gte: monthStart } }, _sum: { amount: true } }),
        ]);
        const evaluation = evaluatePaymentPolicy({
          amount: request.amount.toFixed(), perTransactionLimit: policy.perTransactionLimit.toFixed(),
          dailyUsed: (daily._sum.amount ?? new Prisma.Decimal(0)).toFixed(), dailyLimit: policy.dailyLimit.toFixed(),
          monthlyUsed: (monthly._sum.amount ?? new Prisma.Decimal(0)).toFixed(), monthlyLimit: policy.monthlyLimit.toFixed(),
          approvalThreshold: policy.approvalThreshold.toFixed(), recipient: request.recipient,
          allowedRecipients: policy.allowedRecipients, network: request.network, allowedNetworks: policy.allowedNetworks,
        });
        if (!evaluation.allowed) throw new ForbiddenException("Approval blocked by updated policy: " + evaluation.reason);
      }

      const updated = await tx.paymentAuthorizationRequest.update({
        where: { id: request.id },
        data: { status: decision === "APPROVE" ? "AUTHORIZED" : "REJECTED", decision,
          decisionReason: reason?.slice(0, 500), approvedByUserId: actorUserId, decidedAt: new Date() },
      });
      await this.audit.recordInTransaction(tx, { organizationId, actorUserId,
        action: decision === "APPROVE" ? "PAYMENT_APPROVAL_GRANTED" : "PAYMENT_APPROVAL_REJECTED",
        resourceType: "PAYMENT_AUTHORIZATION", resourceId: updated.id,
        metadata: { decision, status: updated.status, reason: reason?.slice(0, 500) ?? null } });
      return updated;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    if ("expired" in result) throw new ConflictException("Payment authorization request has expired and was marked EXPIRED.");
    return result;
  }

  async setEmergencyFreeze(organizationId: string, actorUserId: string, frozen: boolean, reason?: string) {
    return this.prisma.$transaction(async (tx) => {
      const control = await tx.organizationPaymentControl.upsert({
        where: { organizationId },
        create: { organizationId, frozen, freezeReason: frozen ? reason?.slice(0, 500) ?? "Emergency freeze activated" : null, updatedById: actorUserId },
        update: { frozen, freezeReason: frozen ? reason?.slice(0, 500) ?? "Emergency freeze activated" : null, updatedById: actorUserId },
      });
      await this.audit.recordInTransaction(tx, {
        organizationId, actorUserId,
        action: frozen ? "PAYMENTS_EMERGENCY_FROZEN" : "PAYMENTS_EMERGENCY_UNFROZEN",
        resourceType: "ORGANIZATION_PAYMENT_CONTROL", resourceId: organizationId,
        metadata: { reason: control.freezeReason },
      });
      return control;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async getEmergencyControl(organizationId: string) {
    return await this.prisma.organizationPaymentControl.findUnique({ where: { organizationId } })
      ?? { organizationId, frozen: false, freezeReason: null };
  }

  async listAuthorizations(organizationId: string, status?: PaymentAuthorizationStatus) {
    return this.prisma.paymentAuthorizationRequest.findMany({
      where: { organizationId, ...(status ? { status } : {}) },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true, agentId: true, requestedByUserId: true, requestedByAgentId: true,
        approvedByUserId: true, amount: true, assetCode: true, network: true,
        recipient: true, sourceAddress: true, status: true, decision: true,
        decisionReason: true, expiresAt: true, createdAt: true, decidedAt: true,
        executedAt: true, stellarTransactionHash: true, stellarLedger: true,
        agent: { select: { name: true } },
      },
    });
  }

  async getAuthorization(organizationId: string, requestId: string) {
    const request = await this.prisma.paymentAuthorizationRequest.findFirst({ where: { id: requestId, organizationId } });
    if (!request) throw new NotFoundException("Payment authorization request not found.");
    return request;
  }
}
