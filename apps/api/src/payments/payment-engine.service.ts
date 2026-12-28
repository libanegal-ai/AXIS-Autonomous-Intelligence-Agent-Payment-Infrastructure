import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { PaymentIntentStatus, Prisma } from "@prisma/client";
import { AuditService } from "../identity/audit.service";
import { PrismaService } from "../prisma/prisma.service";
import { evaluatePaymentPolicy } from "./payment-policy";
import { validateSignedPaymentXdr } from "./stellar-payment-execution";
import { StellarHorizonService } from "./stellar-horizon.service";

type OrganizationContext = { organizationId: string; userId: string; role: "OWNER" | "ADMIN" | "OPERATOR" | "VIEWER" };
type PolicyInput = {
  enabled: boolean;
  maxPerTransaction: string;
  dailyLimit: string;
  approvalThreshold: string;
  allowedAssets: string[];
  allowedRecipients: string[];
};
type IntentInput = { agentId: string; amount: string; assetId: string; recipient: string; memo?: string };
type PaymentActorContext = { organizationId: string; userId?: string; agentId?: string; credentialId?: string };
const DECIMAL = /^(?:0|[1-9][0-9]*)(?:\.[0-9]{1,7})?$/u;
const ASSET = /^(?:native|[A-Z0-9]{1,12}:G[A-Z2-7]{55})$/u;

function assertDecimal(value: unknown, field: string): asserts value is string {
  const integerPart = typeof value === "string" ? value.split(".")[0] : undefined;
  if (typeof value !== "string" || value.length > 64 || !DECIMAL.test(value) || integerPart === undefined || integerPart.length > 29) {
    throw new BadRequestException(`${field} must be a non-negative decimal with at most 7 places.`);
  }
}

function positive(value: string, field: string): void {
  if (new Prisma.Decimal(value).lte(0)) throw new BadRequestException(`${field} must be greater than zero.`);
}

@Injectable()
export class PaymentEngineService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly horizon: StellarHorizonService = new StellarHorizonService(),
  ) {}

  async savePolicy(context: OrganizationContext, agentId: string, input: PolicyInput) {
    if (!input || typeof input !== "object") throw new BadRequestException("A payment policy body is required.");
    if (typeof input.enabled !== "boolean") throw new BadRequestException("enabled must be an explicit boolean.");
    for (const field of ["maxPerTransaction", "dailyLimit", "approvalThreshold"] as const) {
      assertDecimal(input[field], field);
      positive(input[field], field);
    }
    if (!Array.isArray(input.allowedAssets) || input.allowedAssets.length === 0 ||
        input.allowedAssets.length > 20 || input.allowedAssets.some((asset) => typeof asset !== "string" || !ASSET.test(asset))) {
      throw new BadRequestException("allowedAssets must contain 1–20 valid canonical asset identifiers.");
    }
    if (!Array.isArray(input.allowedRecipients) || input.allowedRecipients.length === 0 ||
        input.allowedRecipients.length > 500 || input.allowedRecipients.some((recipient) =>
          typeof recipient !== "string" || recipient.length !== 56 || !/^G[A-Z2-7]{55}$/u.test(recipient))) {
      throw new BadRequestException("allowedRecipients must contain 1–500 valid Stellar public addresses.");
    }

    const agent = await this.prisma.agent.findFirst({
      where: { id: agentId, organizationId: context.organizationId },
      select: { id: true },
    });
    if (!agent) throw new NotFoundException("Agent not found in this organization.");

    return this.prisma.$transaction(async (tx) => {
      const policy = await tx.paymentPolicy.upsert({
        where: { agentId },
        create: {
          organizationId: context.organizationId,
          agentId,
          enabled: input.enabled,
          maxPerTransaction: new Prisma.Decimal(input.maxPerTransaction),
          dailyLimit: new Prisma.Decimal(input.dailyLimit),
          approvalThreshold: new Prisma.Decimal(input.approvalThreshold),
          allowedAssets: [...new Set(input.allowedAssets)],
          allowedRecipients: [...new Set(input.allowedRecipients)],
        },
        update: {
          version: { increment: 1 },
          enabled: input.enabled,
          maxPerTransaction: new Prisma.Decimal(input.maxPerTransaction),
          dailyLimit: new Prisma.Decimal(input.dailyLimit),
          approvalThreshold: new Prisma.Decimal(input.approvalThreshold),
          allowedAssets: [...new Set(input.allowedAssets)],
          allowedRecipients: [...new Set(input.allowedRecipients)],
        },
      });
      await this.audit.recordWithinTransaction(tx, {
        organizationId: context.organizationId,
        actorUserId: context.userId,
        action: "PAYMENT_POLICY_SAVED",
        resourceType: "PaymentPolicy",
        resourceId: policy.id,
        metadata: { agentId, version: policy.version, enabled: policy.enabled },
      });
      return policy;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async getPolicy(context: OrganizationContext, agentId: string) {
    const policy = await this.prisma.paymentPolicy.findFirst({
      where: { agentId, organizationId: context.organizationId },
    });
    if (!policy) throw new NotFoundException("Payment policy not found.");
    return policy;
  }

  async createIntent(context: PaymentActorContext, input: IntentInput, idempotencyKey: string) {
    if (!input || typeof input !== "object" || typeof input.agentId !== "string") throw new BadRequestException("A valid payment intent body is required.");
    const effectiveAgentId = context.agentId ?? input.agentId;
    if (context.agentId && input.agentId !== context.agentId) throw new ForbiddenException("An agent credential may create intents only for its own agent identity.");
    if (!context.userId && !context.agentId) throw new ForbiddenException("A human or authenticated agent principal is required.");
    if (!idempotencyKey || idempotencyKey.length > 128 || !/^[A-Za-z0-9._:-]+$/u.test(idempotencyKey)) {
      throw new BadRequestException("A valid Idempotency-Key header is required.");
    }
    assertDecimal(input.amount, "amount");
    positive(input.amount, "amount");
    if (!ASSET.test(input.assetId)) throw new BadRequestException("Invalid asset identifier.");
    if (typeof input.recipient !== "string" || !/^G[A-Z2-7]{55}$/u.test(input.recipient)) {
      throw new BadRequestException("A valid Stellar recipient public address is required.");
    }
    if (input.memo !== undefined && (typeof input.memo !== "string" || Buffer.byteLength(input.memo, "utf8") > 28)) {
      throw new BadRequestException("Memo must be 28 characters or fewer.");
    }

    const existing = await this.prisma.paymentIntent.findUnique({
      where: { organizationId_idempotencyKey: { organizationId: context.organizationId, idempotencyKey } },
    });
    if (existing) {
      const sameRequest = existing.agentId === effectiveAgentId &&
        new Prisma.Decimal(existing.amount).eq(input.amount) &&
        existing.assetId === input.assetId &&
        existing.recipient === input.recipient &&
        existing.memo === (input.memo ?? null);
      if (!sameRequest) throw new ConflictException("Idempotency key was already used for a different payment request.");
      return existing;
    }

    let created;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        created = await this.prisma.$transaction(async (tx) => {
          const agent = await tx.agent.findFirst({
            where: { id: effectiveAgentId, organizationId: context.organizationId, status: "ACTIVE" },
            select: { id: true },
          });
          if (!agent) throw new NotFoundException("Active agent not found in this organization.");
          if (context.agentId) {
            const liveCredential = context.credentialId ? await tx.agentCredential.findFirst({
              where: {
                id: context.credentialId,
                organizationId: context.organizationId,
                agentId: effectiveAgentId,
                revokedAt: null,
                expiresAt: { gt: new Date() },
                scopes: { has: "payments:intents:create" },
              },
              select: { id: true },
            }) : null;
            if (!liveCredential) throw new ForbiddenException("Agent credential is no longer active or authorised.");
          }

          const policy = await tx.paymentPolicy.findFirst({
            where: { agentId: effectiveAgentId, organizationId: context.organizationId, enabled: true },
          });
          if (!policy) throw new ForbiddenException("No enabled payment policy exists for this agent.");

          const startOfDay = new Date();
          startOfDay.setUTCHours(0, 0, 0, 0);
          const totals = await tx.paymentIntent.aggregate({
            where: {
              organizationId: context.organizationId,
              agentId: effectiveAgentId,
              assetId: input.assetId,
              createdAt: { gte: startOfDay },
              status: { in: [
                PaymentIntentStatus.PENDING_HUMAN_APPROVAL,
                PaymentIntentStatus.READY_FOR_OWNER_SIGNATURE,
                PaymentIntentStatus.OWNER_APPROVED,
                PaymentIntentStatus.SIGNED,
                PaymentIntentStatus.SUBMITTED,
                PaymentIntentStatus.CONFIRMED,
                PaymentIntentStatus.FAILED,
              ] },
            },
            _sum: { amount: true },
          });
          const decision = evaluatePaymentPolicy({
            policy: {
              version: policy.version,
              enabled: policy.enabled,
              maxPerTransaction: policy.maxPerTransaction.toString(),
              dailyLimit: policy.dailyLimit.toString(),
              approvalThreshold: policy.approvalThreshold.toString(),
              allowedAssets: policy.allowedAssets,
              allowedRecipients: policy.allowedRecipients,
            },
            amount: input.amount,
            assetId: input.assetId,
            recipient: input.recipient,
            spentToday: totals._sum.amount?.toString() ?? "0",
          });
          if (decision.outcome === "DENY") throw new ForbiddenException(`Payment denied by policy: ${decision.reason}`);

          const intent = await tx.paymentIntent.create({
            data: {
              organizationId: context.organizationId,
              agentId: effectiveAgentId,
              policyId: policy.id,
              createdByUserId: context.userId,
              createdByAgentId: context.agentId,
              createdByCredentialId: context.credentialId,
              idempotencyKey,
              amount: new Prisma.Decimal(input.amount),
              assetId: input.assetId,
              recipient: input.recipient,
              memo: input.memo,
              status: decision.outcome === "REQUIRE_HUMAN_APPROVAL"
                ? PaymentIntentStatus.PENDING_HUMAN_APPROVAL
                : PaymentIntentStatus.READY_FOR_OWNER_SIGNATURE,
              decisionReason: decision.reason,
              policyVersion: decision.policyVersion,
            },
          });
          await this.audit.recordWithinTransaction(tx, {
            organizationId: context.organizationId,
            actorUserId: context.userId,
            actorAgentId: context.agentId,
            action: "PAYMENT_INTENT_CREATED",
            resourceType: "PaymentIntent",
            resourceId: intent.id,
            metadata: { agentId: effectiveAgentId, amount: input.amount, assetId: input.assetId, status: intent.status, actorType: context.agentId ? "AGENT" : "USER" },
          });
          return intent;
        }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
        break;
      } catch (error) {
        const code = (error as { code?: string }).code;
        if (code === "P2002") {
          const raced = await this.prisma.paymentIntent.findUnique({
            where: { organizationId_idempotencyKey: { organizationId: context.organizationId, idempotencyKey } },
          });
          if (raced) {
            const sameRequest = raced.agentId === effectiveAgentId && new Prisma.Decimal(raced.amount).eq(input.amount) &&
              raced.assetId === input.assetId && raced.recipient === input.recipient && raced.memo === (input.memo ?? null);
            if (!sameRequest) throw new ConflictException("Idempotency key was already used for a different payment request.");
            return raced;
          }
        }
        if (code !== "P2034" || attempt === 2) throw error;
      }
    }
    if (!created) throw new ConflictException("Could not reserve payment intent; retry with the same idempotency key.");
    return created;
  }

  async decideIntent(context: OrganizationContext, intentId: string, decision: "APPROVE" | "REJECT") {
    if (decision !== "APPROVE" && decision !== "REJECT") throw new BadRequestException("Decision must be APPROVE or REJECT.");
    return this.prisma.$transaction(async (tx) => {
      const intent = await tx.paymentIntent.findFirst({
        where: { id: intentId, organizationId: context.organizationId },
      });
      if (!intent) throw new NotFoundException("Payment intent not found.");
      if (intent.status !== PaymentIntentStatus.PENDING_HUMAN_APPROVAL) {
        throw new ConflictException("Only payment intents awaiting human approval can be decided.");
      }
      // The principal that created a human-originated request cannot approve their own request.
      if (intent.createdByUserId && intent.createdByUserId === context.userId) {
        throw new ForbiddenException("The requester cannot approve their own payment intent.");
      }
      if (intent.createdByAgentId && !intent.createdByCredentialId) {
        throw new ForbiddenException("Agent-originated payment intent lacks credential issuer provenance and cannot be approved.");
      }
      if (intent.createdByCredentialId) {
        const issuingCredential = await tx.agentCredential.findUnique({
          where: { id: intent.createdByCredentialId },
          select: { createdByUserId: true },
        });
        if (!issuingCredential || issuingCredential.createdByUserId === context.userId) {
          throw new ForbiddenException("The human who issued the agent credential cannot approve its payment intent.");
        }
      }
      if (decision === "APPROVE") {
        const currentPolicy = await tx.paymentPolicy.findFirst({
          where: { id: intent.policyId, organizationId: context.organizationId },
          select: { enabled: true, version: true },
        });
        if (!currentPolicy || !currentPolicy.enabled || currentPolicy.version !== intent.policyVersion) {
          throw new ConflictException("The payment policy changed after this intent was created; cancel it and create a new intent under the current policy.");
        }
      }
      const updated = await tx.paymentIntent.updateMany({
        where: { id: intent.id, organizationId: context.organizationId, status: PaymentIntentStatus.PENDING_HUMAN_APPROVAL },
        data: decision === "APPROVE"
          ? { status: PaymentIntentStatus.OWNER_APPROVED, approvedByUserId: context.userId, approvedAt: new Date() }
          : { status: PaymentIntentStatus.REJECTED, approvedByUserId: context.userId, approvedAt: new Date() },
      });
      if (updated.count !== 1) throw new ConflictException("Payment intent was decided concurrently; reload it.");
      await this.audit.recordWithinTransaction(tx, {
        organizationId: context.organizationId,
        actorUserId: context.userId,
        action: decision === "APPROVE" ? "PAYMENT_INTENT_OWNER_APPROVED" : "PAYMENT_INTENT_REJECTED",
        resourceType: "PaymentIntent",
        resourceId: intent.id,
        metadata: { previousStatus: intent.status },
      });
      return tx.paymentIntent.findUniqueOrThrow({ where: { id: intent.id } });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async reserveSignedTransaction(context: OrganizationContext, intentId: string, signedTxXdr: string) {
    if (typeof signedTxXdr !== "string" || signedTxXdr.length === 0 || signedTxXdr.length > 64 * 1024) {
      throw new BadRequestException("A bounded signed transaction XDR is required.");
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const intent = await tx.paymentIntent.findFirst({
          where: { id: intentId, organizationId: context.organizationId },
        });
        if (!intent) throw new NotFoundException("Payment intent not found.");
        if (intent.status !== PaymentIntentStatus.READY_FOR_OWNER_SIGNATURE &&
            intent.status !== PaymentIntentStatus.OWNER_APPROVED &&
            intent.status !== PaymentIntentStatus.SIGNED) {
          throw new ConflictException("Only a policy-cleared or owner-approved intent can reserve a wallet signature.");
        }

        const policy = await tx.paymentPolicy.findFirst({
          where: { id: intent.policyId, organizationId: context.organizationId },
          select: { enabled: true, version: true },
        });
        if (!policy || !policy.enabled || policy.version !== intent.policyVersion) {
          throw new ConflictException("The payment policy is disabled or changed; this intent cannot be signed.");
        }

        const linkedWallets = await tx.connectedWallet.findMany({
          where: {
            organizationId: context.organizationId,
            userId: context.userId,
            network: "stellar-testnet",
            status: "VERIFIED",
          },
          select: { publicAddress: true },
        });
        if (linkedWallets.length === 0) {
          throw new ForbiddenException("The authenticated user has no verified Stellar Testnet wallet linked to this organization.");
        }

        let validated: ReturnType<typeof validateSignedPaymentXdr> | null = null;
        let validationError: unknown;
        for (const wallet of linkedWallets) {
          try {
            validated = validateSignedPaymentXdr(signedTxXdr, {
              source: wallet.publicAddress,
              recipient: intent.recipient,
              amount: intent.amount.toString(),
              assetId: intent.assetId,
              memo: intent.memo,
            });
            break;
          } catch (error) {
            validationError = error;
          }
        }
        if (!validated) {
          if (validationError instanceof BadRequestException) throw validationError;
          throw new ForbiddenException("The signed transaction was not authorised by one of this user's verified linked wallets.");
        }

        if (intent.status === PaymentIntentStatus.SIGNED) {
          if (intent.transactionHash === validated.transactionHash) return intent;
          throw new ConflictException("A different transaction hash is already reserved for this payment intent.");
        }
        if (intent.transactionHash) {
          throw new ConflictException("This payment intent already has a transaction hash reserved.");
        }

        const updated = await tx.paymentIntent.updateMany({
          where: {
            id: intent.id,
            organizationId: context.organizationId,
            status: { in: [PaymentIntentStatus.READY_FOR_OWNER_SIGNATURE, PaymentIntentStatus.OWNER_APPROVED] },
            transactionHash: null,
          },
          data: {
            transactionHash: validated.transactionHash,
            status: PaymentIntentStatus.SIGNED,
            signedByUserId: context.userId,
            signedByWalletAddress: validated.source,
            signatureExpiresAt: validated.expiresAt,
          },
        });
        if (updated.count !== 1) {
          throw new ConflictException("Payment intent changed concurrently; reload it before signing.");
        }

        await this.audit.recordWithinTransaction(tx, {
          organizationId: context.organizationId,
          actorUserId: context.userId,
          action: "PAYMENT_INTENT_SIGNATURE_RESERVED",
          resourceType: "PaymentIntent",
          resourceId: intent.id,
          metadata: {
            transactionHash: validated.transactionHash,
            source: validated.source,
            network: "stellar-testnet",
            broadcastedByApi: false,
          },
        });
        return tx.paymentIntent.findUniqueOrThrow({ where: { id: intent.id } });
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if ((error as { code?: string }).code === "P2002") {
        throw new ConflictException("This Stellar transaction hash has already been reserved for another payment intent.");
      }
      throw error;
    }
  }

  async reconcileIntent(context: OrganizationContext, intentId: string) {
    const intent = await this.prisma.paymentIntent.findFirst({
      where: { id: intentId, organizationId: context.organizationId },
    });
    if (!intent) throw new NotFoundException("Payment intent not found.");
    if (intent.status === PaymentIntentStatus.CONFIRMED || intent.status === PaymentIntentStatus.FAILED || intent.status === PaymentIntentStatus.EXPIRED) return intent;
    if (intent.status !== PaymentIntentStatus.SIGNED || !intent.transactionHash ||
        !intent.signedByUserId || !intent.signedByWalletAddress) {
      throw new ConflictException("Only a signed intent with a reserved transaction hash can be reconciled.");
    }

    let record: any;
    let operationPage: any;
    try {
      record = await this.horizon.getTransaction(intent.transactionHash);
    } catch (error) {
      const status = (error as { response?: { status?: number }; status?: number }).response?.status ??
        (error as { status?: number }).status;
      if (status === 404) {
        const signatureExpiresAt = intent.signatureExpiresAt;
        if (signatureExpiresAt && signatureExpiresAt <= new Date()) {
          return this.prisma.$transaction(async (tx) => {
            const expired = await tx.paymentIntent.updateMany({
              where: {
                id: intent.id,
                organizationId: context.organizationId,
                status: PaymentIntentStatus.SIGNED,
                transactionHash: intent.transactionHash,
              },
              data: { status: PaymentIntentStatus.EXPIRED },
            });
            if (expired.count !== 1) {
              const current = await tx.paymentIntent.findFirst({
                where: { id: intent.id, organizationId: context.organizationId },
              });
              if (current && current.status === PaymentIntentStatus.EXPIRED) return current;
              throw new ConflictException("Payment intent changed while expiring an unsubmitted signature.");
            }
            await this.audit.recordWithinTransaction(tx, {
              organizationId: context.organizationId,
              actorUserId: context.userId,
              action: "PAYMENT_INTENT_SIGNATURE_EXPIRED",
              resourceType: "PaymentIntent",
              resourceId: intent.id,
              metadata: { transactionHash: intent.transactionHash, signatureExpiresAt: signatureExpiresAt.toISOString() },
            });
            return tx.paymentIntent.findUniqueOrThrow({ where: { id: intent.id } });
          }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
        }
        throw new ConflictException("The reserved transaction is not yet visible on Stellar Testnet Horizon.");
      }
      throw new ServiceUnavailableException("Stellar Testnet Horizon could not be queried; the signed intent remains reserved.");
    }

    try {
      operationPage = await this.horizon.getOperations(intent.transactionHash);
    } catch (error) {
      const status = (error as { response?: { status?: number }; status?: number }).response?.status ??
        (error as { status?: number }).status;
      if (status === 404) {
        throw new ConflictException("The transaction is visible on Horizon, but its operation record is not yet available; retry reconciliation.");
      }
      throw new ServiceUnavailableException("Stellar Testnet Horizon operation lookup failed; the signed intent remains reserved.");
    }

    const records = Array.isArray(operationPage?.records) ? operationPage.records : [];
    if (record.successful === true && records.length === 0) {
      throw new ConflictException("The transaction is visible on Horizon, but its operation record is not yet available; retry reconciliation.");
    }
    const operation = records[0];
    const memoMatches = intent.memo === null
      ? (record.memo_type === "none" || record.memo_type === undefined) &&
        (record.memo === null || record.memo === undefined)
      : record.memo_type === "text" && record.memo === intent.memo;
    const exactPayment = record.hash === intent.transactionHash &&
      record.source_account === intent.signedByWalletAddress &&
      record.successful === true &&
      Number(record.ledger ?? record.ledger_attr) > 0 &&
      records.length === 1 &&
      operation?.type === "payment" &&
      operation.from === intent.signedByWalletAddress &&
      operation.to === intent.recipient &&
      typeof operation.amount === "string" &&
      /^(?:0|[1-9][0-9]*)(?:\.[0-9]{1,7})?$/u.test(operation.amount) &&
      new Prisma.Decimal(operation.amount).eq(intent.amount) &&
      operation.asset_type === "native" &&
      intent.assetId === "native" &&
      memoMatches;

    const now = new Date();
    const nextStatus = exactPayment ? PaymentIntentStatus.CONFIRMED : PaymentIntentStatus.FAILED;
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.paymentIntent.updateMany({
        where: {
          id: intent.id,
          organizationId: context.organizationId,
          status: PaymentIntentStatus.SIGNED,
          transactionHash: intent.transactionHash,
        },
        data: {
          status: nextStatus,
          submittedAt: intent.submittedAt ?? now,
          confirmedAt: exactPayment ? now : null,
        },
      });
      if (updated.count !== 1) {
        const current = await tx.paymentIntent.findFirst({
          where: { id: intent.id, organizationId: context.organizationId },
        });
        if (current && (current.status === PaymentIntentStatus.CONFIRMED || current.status === PaymentIntentStatus.FAILED)) return current;
        throw new ConflictException("Payment intent changed during Horizon reconciliation; reload it.");
      }

      await this.audit.recordWithinTransaction(tx, {
        organizationId: context.organizationId,
        actorUserId: context.userId,
        action: "PAYMENT_INTENT_SUBMITTED",
        resourceType: "PaymentIntent",
        resourceId: intent.id,
        metadata: { transactionHash: intent.transactionHash, horizonSuccessful: record.successful === true },
      });
      await this.audit.recordWithinTransaction(tx, {
        organizationId: context.organizationId,
        actorUserId: context.userId,
        action: exactPayment ? "PAYMENT_INTENT_CONFIRMED" : "PAYMENT_INTENT_RECONCILIATION_FAILED",
        resourceType: "PaymentIntent",
        resourceId: intent.id,
        metadata: {
          transactionHash: intent.transactionHash,
          exactPaymentMatch: exactPayment,
          ledger: record.ledger ?? record.ledger_attr ?? null,
          failureReason: exactPayment ? null : "HORIZON_RECORD_DID_NOT_MATCH_RESERVED_PAYMENT_INTENT",
        },
      });
      return tx.paymentIntent.findUniqueOrThrow({ where: { id: intent.id } });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async cancelIntent(context: OrganizationContext, intentId: string) {
    return this.prisma.$transaction(async (tx) => {
      const intent = await tx.paymentIntent.findFirst({
        where: { id: intentId, organizationId: context.organizationId },
      });
      if (!intent) throw new NotFoundException("Payment intent not found.");
      const cancellable: PaymentIntentStatus[] = [
        PaymentIntentStatus.PENDING_HUMAN_APPROVAL,
        PaymentIntentStatus.READY_FOR_OWNER_SIGNATURE,
        PaymentIntentStatus.OWNER_APPROVED,
      ];
      if (!cancellable.includes(intent.status)) {
        throw new ConflictException("Only an intent not yet submitted to the network can be cancelled.");
      }
      const result = await tx.paymentIntent.updateMany({
        where: { id: intent.id, organizationId: context.organizationId, status: { in: cancellable } },
        data: { status: PaymentIntentStatus.CANCELLED },
      });
      if (result.count !== 1) throw new ConflictException("Payment intent changed concurrently; reload it.");
      await this.audit.recordWithinTransaction(tx, {
        organizationId: context.organizationId,
        actorUserId: context.userId,
        action: "PAYMENT_INTENT_CANCELLED",
        resourceType: "PaymentIntent",
        resourceId: intent.id,
        metadata: { previousStatus: intent.status },
      });
      return tx.paymentIntent.findUniqueOrThrow({ where: { id: intent.id } });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async listIntents(context: OrganizationContext, take = 50) {
    const boundedTake = Number.isInteger(take) ? Math.min(Math.max(take, 1), 100) : 50;
    return this.prisma.paymentIntent.findMany({
      where: { organizationId: context.organizationId },
      orderBy: { createdAt: "desc" },
      take: boundedTake,
    });
  }
}
