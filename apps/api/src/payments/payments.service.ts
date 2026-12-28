import {
  BadRequestException, ConflictException, ForbiddenException, Inject, Injectable, NotFoundException,
} from "@nestjs/common";
import { Prisma, PaymentIntentStatus } from "@prisma/client";
import { StrKey } from "@stellar/stellar-sdk";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../identity/audit.service";

const NETWORK = "TESTNET";
const HORIZON = "https://horizon-testnet.stellar.org";

type RequestPayment = {
  organizationId: string; userId: string; agentId?: string; assetCode: string;
  amount: string; destination: string; memo?: string; idempotencyKey: string; ipAddress?: string;
};
type HorizonTransaction = {
  successful?: boolean; source_account?: string; memo_type?: string; memo?: string;
};
type HorizonOperation = {
  type?: string; source_account?: string; to?: string; amount?: string; asset_type?: string;
};

export function parseAmount(value: string): Prisma.Decimal {
  if (typeof value !== "string" || !/^(0|[1-9][0-9]{0,17})(\.[0-9]{1,7})?$/u.test(value)) {
    throw new BadRequestException("Amount must be a positive decimal string with at most 7 fractional digits.");
  }
  const amount = new Prisma.Decimal(value);
  if (!amount.isFinite() || amount.lte(0)) throw new BadRequestException("Amount must be greater than zero.");
  return amount;
}

function validPublicKey(value: string): boolean {
  try { return Buffer.from(StrKey.decodeEd25519PublicKey(value)).length === 32; }
  catch { return false; }
}

export function sameAmount(a: string, b: string): boolean {
  try { return new Prisma.Decimal(a).eq(new Prisma.Decimal(b)); }
  catch { return false; }
}

@Injectable()
export class PaymentsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  private async withSerializableRetry<T>(operation: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        return await this.prisma.$transaction(operation, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
      } catch (error) {
        if ((error as { code?: string }).code !== "P2034" || attempt === 2) throw error;
        await new Promise((resolve) => setTimeout(resolve, 25 * (attempt + 1)));
      }
    }
    throw new ConflictException("Payment request could not be serialized; retry with the same idempotency key.");
  }

  async upsertPolicy(input: {
    organizationId: string; userId: string; assetCode: string;
    maxPerTransaction: string; maxDailyTotal: string; approvalCount: number; enabled: boolean;
  }) {
    if (input.assetCode !== "XLM") throw new BadRequestException("Only native XLM on Stellar Testnet is enabled in this release.");
    const perTx = parseAmount(input.maxPerTransaction);
    const daily = parseAmount(input.maxDailyTotal);
    if (perTx.gt(daily)) throw new BadRequestException("Per-transaction cap cannot exceed the daily cap.");
    if (!Number.isInteger(input.approvalCount) || input.approvalCount < 1 || input.approvalCount > 5) {
      throw new BadRequestException("approvalCount must be an integer from 1 to 5.");
    }
    const policy = await this.prisma.paymentPolicy.upsert({
      where: { organizationId_network_assetCode: { organizationId: input.organizationId, network: NETWORK, assetCode: "XLM" } },
      create: {
        organizationId: input.organizationId, network: NETWORK, assetCode: "XLM",
        maxPerTransaction: perTx, maxDailyTotal: daily, approvalCount: input.approvalCount, enabled: input.enabled,
      },
      update: { maxPerTransaction: perTx, maxDailyTotal: daily, approvalCount: input.approvalCount, enabled: input.enabled, version: { increment: 1 } },
    });
    await this.audit.record({
      organizationId: input.organizationId, actorUserId: input.userId,
      action: "PAYMENT_POLICY_UPDATED", resourceType: "PAYMENT_POLICY", resourceId: policy.id,
      metadata: { network: NETWORK, assetCode: "XLM", approvalCount: input.approvalCount, enabled: input.enabled },
    });
    return policy;
  }

  async listPolicies(organizationId: string) {
    return this.prisma.paymentPolicy.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" } });
  }

  async createIntent(input: RequestPayment) {
    if (input.assetCode !== "XLM") throw new BadRequestException("Only native XLM on Stellar Testnet is enabled.");
    if (!validPublicKey(input.destination)) throw new BadRequestException("A valid Stellar destination address is required.");
    if (!/^[A-Za-z0-9:_-]{16,128}$/u.test(input.idempotencyKey)) throw new BadRequestException("A valid idempotencyKey (16-128 safe characters) is required.");
    if (input.memo !== undefined && (typeof input.memo !== "string" || input.memo.length > 28 || /[^\x20-\x7E]/u.test(input.memo))) {
      throw new BadRequestException("Stellar text memo must be printable ASCII and no longer than 28 bytes.");
    }
    const amount = parseAmount(input.amount);
    return this.withSerializableRetry(async (tx) => {
      const existing = await tx.paymentIntent.findUnique({
        where: { organizationId_idempotencyKey: { organizationId: input.organizationId, idempotencyKey: input.idempotencyKey } },
      });
      if (existing) {
        const same = existing.assetCode === input.assetCode && existing.destination === input.destination &&
          existing.memo === (input.memo ?? null) && existing.amount.eq(amount) && existing.agentId === (input.agentId ?? null);
        if (!same) throw new ConflictException("Idempotency key was already used with a different payment payload.");
        return existing;
      }
      const policy = await tx.paymentPolicy.findUnique({
        where: { organizationId_network_assetCode: { organizationId: input.organizationId, network: NETWORK, assetCode: "XLM" } },
      });
      if (!policy?.enabled) throw new ForbiddenException("No enabled XLM Testnet payment policy exists for this organization.");
      if (amount.gt(policy.maxPerTransaction)) throw new ForbiddenException("Payment exceeds the per-transaction policy limit.");
      if (input.agentId) {
        const agent = await tx.agent.findFirst({ where: { id: input.agentId, organizationId: input.organizationId, status: "ACTIVE" }, select: { id: true } });
        if (!agent) throw new ForbiddenException("Agent is not active in this organization.");
      }
      const dayStart = new Date();
      dayStart.setUTCHours(0, 0, 0, 0);
      const aggregate = await tx.paymentIntent.aggregate({
        where: {
          organizationId: input.organizationId, network: NETWORK, assetCode: "XLM",
          createdAt: { gte: dayStart },
          OR: [
            { status: { in: ["SUBMITTED", "CONFIRMED"] } },
            { status: { in: ["PENDING_APPROVAL", "APPROVED"] }, expiresAt: { gt: new Date() } },
          ],
        },
        _sum: { amount: true },
      });
      const alreadyReserved = aggregate._sum.amount ?? new Prisma.Decimal(0);
      if (alreadyReserved.plus(amount).gt(policy.maxDailyTotal)) throw new ForbiddenException("Payment would exceed the organization's daily XLM limit.");
      const intent = await tx.paymentIntent.create({
        data: {
          organizationId: input.organizationId, agentId: input.agentId, requestedByUserId: input.userId,
          network: NETWORK, assetCode: "XLM", amount, destination: input.destination, memo: input.memo,
          idempotencyKey: input.idempotencyKey, policyVersion: policy.version, expiresAt: new Date(Date.now() + 15 * 60 * 1000),
        },
      });
      await this.audit.recordInTransaction(tx, {
        organizationId: input.organizationId, actorUserId: input.userId,
        actorAgentId: input.agentId, action: "PAYMENT_INTENT_CREATED", resourceType: "PAYMENT_INTENT",
        resourceId: intent.id, metadata: { network: NETWORK, assetCode: "XLM", amount: amount.toFixed(), destination: input.destination },
        ipAddress: input.ipAddress,
      });
      return intent;
    });
  }

  async listIntents(organizationId: string) {
    return this.prisma.paymentIntent.findMany({
      where: { organizationId }, include: { approvals: { select: { approverUserId: true, decision: true, createdAt: true } }, execution: true },
      orderBy: { createdAt: "desc" }, take: 100,
    });
  }

  async approve(input: { organizationId: string; userId: string; intentId: string; decision: "APPROVE" | "REJECT"; reason?: string }) {
    return this.withSerializableRetry(async (tx) => {
      const intent = await tx.paymentIntent.findFirst({ where: { id: input.intentId, organizationId: input.organizationId } });
      if (!intent) throw new NotFoundException("Payment intent not found.");
      if (intent.requestedByUserId === input.userId) throw new ForbiddenException("The requester cannot approve their own payment.");
      if (intent.status === "PENDING_APPROVAL" && intent.expiresAt <= new Date()) {
        await tx.paymentIntent.update({ where: { id: intent.id }, data: { status: "EXPIRED" } });
        await this.audit.recordInTransaction(tx, {
          organizationId: input.organizationId, actorUserId: input.userId,
          action: "PAYMENT_INTENT_EXPIRED", resourceType: "PAYMENT_INTENT", resourceId: intent.id,
        });
        return { intentId: intent.id, status: "EXPIRED" };
      }
      if (intent.status !== "PENDING_APPROVAL") throw new ConflictException("Payment is not awaiting approval.");
      const member = await tx.membership.findUnique({
        where: { organizationId_userId: { organizationId: input.organizationId, userId: input.userId } },
        select: { role: true },
      });
      if (!member || !["OWNER", "ADMIN", "OPERATOR"].includes(member.role)) throw new ForbiddenException("An authorized human operator is required.");
      const priorApproval = await tx.paymentApproval.findUnique({
        where: { intentId_approverUserId: { intentId: intent.id, approverUserId: input.userId } },
      });
      if (priorApproval) throw new ConflictException("This user has already made an approval decision for this payment.");
      await tx.paymentApproval.create({
        data: { intentId: intent.id, approverUserId: input.userId, decision: input.decision, reason: input.reason },
      });
      let status: PaymentIntentStatus = input.decision === "REJECT" ? "REJECTED" : "PENDING_APPROVAL";
      if (input.decision === "APPROVE") {
        const policy = await tx.paymentPolicy.findUnique({
          where: { organizationId_network_assetCode: { organizationId: input.organizationId, network: NETWORK, assetCode: intent.assetCode } },
        });
        if (!policy?.enabled) throw new ForbiddenException("Payment policy is disabled.");
        if (policy.version !== intent.policyVersion) {
          throw new ConflictException("Payment policy changed after this intent was created. Create a new payment intent for review.");
        }
        const approvals = await tx.paymentApproval.count({ where: { intentId: intent.id, decision: "APPROVE" } });
        if (approvals >= policy.approvalCount) status = "APPROVED";
      }
      await tx.paymentIntent.update({ where: { id: intent.id }, data: { status } });
      await this.audit.recordInTransaction(tx, {
        organizationId: input.organizationId, actorUserId: input.userId,
        action: input.decision === "APPROVE" ? "PAYMENT_APPROVAL_RECORDED" : "PAYMENT_REJECTED",
        resourceType: "PAYMENT_INTENT", resourceId: intent.id,
        metadata: { decision: input.decision, resultingStatus: status },
      });
      return { intentId: intent.id, status };
    });
  }

  async recordSubmission(input: { organizationId: string; userId: string; intentId: string; transactionHash: string; sourceAddress: string }) {
    if (!/^[0-9a-f]{64}$/iu.test(input.transactionHash)) throw new BadRequestException("A 64-character Stellar transaction hash is required.");
    if (!validPublicKey(input.sourceAddress)) throw new BadRequestException("A valid Stellar source address is required.");
    const linked = await this.prisma.connectedWallet.findFirst({
      where: { organizationId: input.organizationId, userId: input.userId, network: "stellar-testnet", publicAddress: input.sourceAddress, status: "VERIFIED" },
      select: { id: true },
    });
    if (!linked) throw new ForbiddenException("Link and verify this wallet before recording a submission.");
    return this.withSerializableRetry(async (tx) => {
      const intent = await tx.paymentIntent.findFirst({ where: { id: input.intentId, organizationId: input.organizationId } });
      if (!intent) throw new NotFoundException("Payment intent not found.");
      // Resolve an existing reservation before checking the intent's new status:
      // an identical retry must remain idempotent after the first call moved it to SUBMITTED.
      const prior = await tx.paymentExecution.findUnique({ where: { intentId: intent.id } });
      if (prior) {
        if (prior.transactionHash === input.transactionHash && prior.sourceAddress === input.sourceAddress) return prior;
        throw new ConflictException("A submission is already recorded for this payment.");
      }
      if (intent.status === "APPROVED" && intent.expiresAt <= new Date()) {
        await tx.paymentIntent.update({ where: { id: intent.id }, data: { status: "EXPIRED" } });
        await this.audit.recordInTransaction(tx, {
          organizationId: input.organizationId, actorUserId: input.userId,
          action: "PAYMENT_INTENT_EXPIRED", resourceType: "PAYMENT_INTENT", resourceId: intent.id,
        });
        return { expired: true, intentId: intent.id, status: "EXPIRED" };
      }
      if (intent.status !== "APPROVED") throw new ConflictException("Payment has not been approved.");
      const policy = await tx.paymentPolicy.findUnique({
        where: { organizationId_network_assetCode: { organizationId: input.organizationId, network: NETWORK, assetCode: intent.assetCode } },
      });
      if (!policy?.enabled || intent.amount.gt(policy.maxPerTransaction)) {
        throw new ForbiddenException("Payment policy is disabled or the approved amount is no longer permitted.");
      }
      if (policy.version !== intent.policyVersion) {
        throw new ConflictException("Payment policy changed after approval. Create a new payment intent for review.");
      }
      const execution = await tx.paymentExecution.create({
        data: { intentId: intent.id, transactionHash: input.transactionHash, sourceAddress: input.sourceAddress, network: NETWORK, status: "RECORDED", submittedAt: new Date() },
      });
      await tx.paymentIntent.update({ where: { id: intent.id }, data: { status: "SUBMITTED" } });
      await this.audit.recordInTransaction(tx, {
        organizationId: input.organizationId, actorUserId: input.userId,
        action: "PAYMENT_SUBMISSION_RECORDED", resourceType: "PAYMENT_EXECUTION", resourceId: execution.id,
        metadata: { transactionHash: input.transactionHash, network: NETWORK },
      });
      return execution;
    });
  }

  async reconcile(input: { organizationId: string; userId: string; intentId: string }) {
    const intent = await this.prisma.paymentIntent.findFirst({
      where: { id: input.intentId, organizationId: input.organizationId, status: { in: ["SUBMITTED", "CONFIRMED"] } },
      include: { execution: true },
    });
    if (intent?.status === "CONFIRMED" && intent.execution?.transactionHash) {
      return { intentId: intent.id, status: "CONFIRMED", transactionHash: intent.execution.transactionHash, verificationSource: intent.execution.verificationSource };
    }
    if (!intent?.execution?.transactionHash || !intent.execution.sourceAddress) throw new NotFoundException("Submitted payment execution not found.");
    const hash = intent.execution.transactionHash;
    const txResponse = await fetch(HORIZON + "/transactions/" + encodeURIComponent(hash), { headers: { accept: "application/json" }, signal: AbortSignal.timeout(10000) });
    if (txResponse.status === 404) throw new ConflictException("Transaction is not yet visible on Stellar Testnet; reconciliation can be retried.");
    if (!txResponse.ok) throw new ConflictException("Stellar Horizon is temporarily unavailable.");
    const chainTx = await txResponse.json() as HorizonTransaction;
    const opsResponse = await fetch(HORIZON + "/transactions/" + encodeURIComponent(hash) + "/operations?limit=200&order=asc", { headers: { accept: "application/json" }, signal: AbortSignal.timeout(10000) });
    if (!opsResponse.ok) throw new ConflictException("Unable to retrieve Stellar transaction operations.");
    const opsBody = await opsResponse.json() as { _embedded?: { records?: HorizonOperation[] } };
    const operations = opsBody._embedded?.records ?? [];
    const matching = operations.filter((op) =>
      op.type === "payment" && op.source_account === intent.execution?.sourceAddress &&
      op.to === intent.destination && op.asset_type === "native" &&
      typeof op.amount === "string" && sameAmount(op.amount, intent.amount.toFixed(18)),
    );
    const memoMatches = intent.memo === null
      ? (!chainTx.memo_type || chainTx.memo_type === "none")
      : chainTx.memo_type === "text" && chainTx.memo === intent.memo;
    const valid = chainTx.successful === true && chainTx.source_account === intent.execution.sourceAddress &&
      operations.length === 1 && matching.length === 1 && memoMatches;
    if (!valid) {
      await this.prisma.$transaction(async (db) => {
        await db.paymentExecution.update({ where: { intentId: intent.id }, data: { status: "FAILED", failureCode: "CHAIN_ENVELOPE_MISMATCH", verificationSource: "STELLAR_TESTNET_HORIZON" } });
        await db.paymentIntent.update({ where: { id: intent.id }, data: { status: "FAILED" } });
        await this.audit.recordInTransaction(db, {
          organizationId: input.organizationId, actorUserId: input.userId,
          action: "PAYMENT_RECONCILIATION_FAILED", resourceType: "PAYMENT_INTENT", resourceId: intent.id,
          metadata: { transactionHash: hash, reason: "CHAIN_ENVELOPE_MISMATCH" },
        });
      });
      throw new ConflictException("On-chain transaction does not exactly match the approved payment; it has been marked failed.");
    }
    return this.prisma.$transaction(async (db) => {
      const current = await db.paymentIntent.findFirst({ where: { id: intent.id, organizationId: input.organizationId, status: "SUBMITTED" } });
      if (!current) throw new ConflictException("Payment state changed during reconciliation.");
      const execution = await db.paymentExecution.update({
        where: { intentId: intent.id },
        data: { status: "CONFIRMED", verifiedAt: new Date(), verificationSource: "STELLAR_TESTNET_HORIZON" },
      });
      await db.paymentIntent.update({ where: { id: intent.id }, data: { status: "CONFIRMED" } });
      await this.audit.recordInTransaction(db, {
        organizationId: input.organizationId, actorUserId: input.userId,
        action: "PAYMENT_RECONCILED_CONFIRMED", resourceType: "PAYMENT_EXECUTION", resourceId: execution.id,
        metadata: { transactionHash: hash, network: NETWORK, verificationSource: "STELLAR_TESTNET_HORIZON" },
      });
      return { intentId: intent.id, status: "CONFIRMED", transactionHash: hash, verificationSource: "STELLAR_TESTNET_HORIZON" };
    });
  }
}
