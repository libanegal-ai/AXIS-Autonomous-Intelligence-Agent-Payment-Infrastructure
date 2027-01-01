import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Horizon } from "@stellar/stellar-sdk";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../identity/audit.service";

const TESTNET_HORIZON = "https://horizon-testnet.stellar.org";
const HASH_PATTERN = /^[0-9a-f]{64}$/iu;

@Injectable()
export class TestnetPaymentReconciliationService {
  private readonly horizon = new Horizon.Server(TESTNET_HORIZON);
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  async verify(organizationId: string, actorUserId: string, authorizationId: string, transactionHash: string) {
    if (!HASH_PATTERN.test(transactionHash)) throw new ConflictException("A 64-character Stellar transaction hash is required.");
    const authorization = await this.prisma.paymentAuthorizationRequest.findFirst({ where: { id: authorizationId, organizationId } });
    if (!authorization) throw new NotFoundException("Payment authorization not found.");
    const hash = transactionHash.toLowerCase();
    if (authorization.status === "EXECUTED" && authorization.stellarTransactionHash === hash) return authorization;
    if (authorization.status !== "AUTHORIZED") throw new ConflictException("Only an AUTHORIZED payment can be reconciled.");
    if (authorization.network !== "stellar-testnet" || authorization.assetCode !== "XLM" || !authorization.sourceAddress)
      throw new ConflictException("Only source-bound native XLM Stellar Testnet authorizations are supported.");
    const sourceAddress = authorization.sourceAddress;
    const linkedWallet = await this.prisma.connectedWallet.findFirst({
      where: { organizationId, network: authorization.network, address: sourceAddress, status: "VERIFIED", revokedAt: null },
      select: { id: true },
    });
    if (!linkedWallet) throw new ConflictException("Source wallet link was revoked or is no longer verified; reconciliation is blocked.");
    if (authorization.expiresAt <= new Date()) throw new ConflictException("Payment authorization has expired.");

    let txRecord: any;
    let operations: any;
    try {
      txRecord = await this.horizon.transactions().transaction(hash).call();
      operations = await this.horizon.operations().forTransaction(hash).limit(2).call();
    } catch {
      throw new ConflictException("Transaction could not be retrieved from Stellar Testnet Horizon.");
    }
    if (authorization.expiresAt <= new Date())
      throw new ConflictException("Payment authorization has expired.");
    const transactionCreatedAt = typeof txRecord?.created_at === "string"
      ? new Date(txRecord.created_at)
      : new Date(NaN);
    if (!Number.isFinite(transactionCreatedAt.getTime()) ||
        transactionCreatedAt < authorization.createdAt ||
        transactionCreatedAt > authorization.expiresAt)
      throw new ConflictException("Horizon transaction timestamp is outside the authorization window.");
    const records = Array.isArray(operations?.records) ? operations.records : [];
    if (txRecord?.hash !== hash || txRecord?.successful !== true || !Number.isInteger(txRecord?.ledger_attr) ||
        txRecord?.source_account !== sourceAddress || txRecord?.memo_type !== "none" || records.length !== 1)
      throw new ConflictException("Horizon transaction evidence does not match this authorization.");
    const payment = records[0];
    if (authorization.amount.decimalPlaces() > 7) {
      throw new ConflictException("Authorized amount exceeds Stellar's 7-decimal precision.");
    }
    if (payment?.type !== "payment" || payment?.from !== sourceAddress ||
        payment?.to !== authorization.recipient || payment?.amount !== authorization.amount.toFixed(7) ||
        payment?.asset_type !== "native")
      throw new ConflictException("Confirmed payment differs from the authorized source, destination, asset or amount.");

    try {
      const outcome = await this.prisma.$transaction(async (tx) => {
        const reconciliationTime = new Date();
        if (authorization.expiresAt <= reconciliationTime)
          throw new ConflictException("Payment authorization has expired.");
        const currentLinkedWallet = await tx.connectedWallet.findFirst({
          where: { organizationId, network: authorization.network, address: sourceAddress, status: "VERIFIED", revokedAt: null },
          select: { id: true },
        });
        if (!currentLinkedWallet) throw new ConflictException("Source wallet link was revoked before reconciliation completed.");
        const result = await tx.paymentAuthorizationRequest.updateMany({
          where: { id: authorization.id, organizationId, status: "AUTHORIZED", expiresAt: { gt: reconciliationTime }, stellarTransactionHash: null },
          data: { status: "EXECUTED", executedAt: new Date(), stellarTransactionHash: hash,
            stellarLedger: txRecord.ledger_attr, stellarVerifiedAt: new Date() },
        });
        if (result.count !== 1) return { updated: false as const };
        await this.audit.recordInTransaction(tx, { organizationId, actorUserId, action: "PAYMENT_EXECUTION_INDEPENDENTLY_VERIFIED",
          resourceType: "PAYMENT_AUTHORIZATION", resourceId: authorization.id,
          metadata: { transactionHash: hash, ledger: txRecord.ledger_attr, network: "stellar-testnet", assetCode: "XLM" } });
        return { updated: true as const };
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
      if (!outcome.updated) {
        const current = await this.prisma.paymentAuthorizationRequest.findFirst({ where: { id: authorization.id, organizationId } });
        if (current?.status === "EXECUTED" && current.stellarTransactionHash === hash) return current;
        throw new ConflictException("Authorization was reconciled or changed concurrently.");
      }
    } catch (error) {
      if (error instanceof ConflictException) throw error;
      throw new ConflictException("Transaction hash is already used or reconciliation failed.");
    }
    return this.prisma.paymentAuthorizationRequest.findFirst({ where: { id: authorization.id, organizationId } });
  }
}
