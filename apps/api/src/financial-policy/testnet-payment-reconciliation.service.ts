import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { Horizon } from "@stellar/stellar-sdk";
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
    if (authorization.expiresAt <= new Date()) throw new ConflictException("Payment authorization has expired.");

    let txRecord: any;
    let operations: any;
    try {
      txRecord = await this.horizon.transactions().transaction(hash).call();
      operations = await this.horizon.operations().forTransaction(hash).limit(2).call();
    } catch {
      throw new ConflictException("Transaction could not be retrieved from Stellar Testnet Horizon.");
    }
    const records = Array.isArray(operations?.records) ? operations.records : [];
    if (txRecord?.hash !== hash || txRecord?.successful !== true || !Number.isInteger(txRecord?.ledger_attr) ||
        txRecord?.source_account !== authorization.sourceAddress || txRecord?.memo_type !== "none" || records.length !== 1)
      throw new ConflictException("Horizon transaction evidence does not match this authorization.");
    const payment = records[0];
    if (payment?.type !== "payment" || payment?.from !== authorization.sourceAddress ||
        payment?.to !== authorization.recipient || payment?.amount !== authorization.amount.toFixed() ||
        payment?.asset_type !== "native")
      throw new ConflictException("Confirmed payment differs from the authorized source, destination, asset or amount.");

    try {
      return await this.prisma.$transaction(async (tx) => {
        const result = await tx.paymentAuthorizationRequest.updateMany({
          where: { id: authorization.id, organizationId, status: "AUTHORIZED", stellarTransactionHash: null },
          data: { status: "EXECUTED", executedAt: new Date(), stellarTransactionHash: hash,
            stellarLedger: txRecord.ledger_attr, stellarVerifiedAt: new Date() },
        });
        if (result.count !== 1) {
          const current = await tx.paymentAuthorizationRequest.findFirst({ where: { id: authorization.id, organizationId } });
          if (current?.status === "EXECUTED" && current.stellarTransactionHash === hash) return current;
          throw new ConflictException("Authorization was reconciled or changed concurrently.");
        }
        await this.audit.recordInTransaction(tx, {
          organizationId, actorUserId, action: "PAYMENT_EXECUTION_INDEPENDENTLY_VERIFIED",
          resourceType: "PAYMENT_AUTHORIZATION", resourceId: authorization.id,
          metadata: { transactionHash: hash, ledger: txRecord.ledger_attr, network: "stellar-testnet", assetCode: "XLM" },
        });
        return tx.paymentAuthorizationRequest.findFirst({ where: { id: authorization.id, organizationId } });
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (error instanceof ConflictException) throw error;
      if ((error as { code?: string }).code === "P2002") {
        throw new ConflictException("Transaction hash has already been used by another authorization.");
      }
      // Preserve server-side failures as 5xx responses. In particular, an audit
      // persistence failure must not be misreported as a client conflict.
      throw error;
    }
  }
}
