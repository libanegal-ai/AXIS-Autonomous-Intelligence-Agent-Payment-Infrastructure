import { ConflictException, Inject, Injectable, NotFoundException, Optional } from "@nestjs/common";
import { Horizon, Networks, TransactionBuilder } from "@stellar/stellar-sdk";
import { PrismaService } from "../prisma/prisma.service";
import { TestnetPaymentReconciliationService } from "./testnet-payment-reconciliation.service";
import { verifySignedStellarTestnetXdr } from "../signing/signed-testnet-verifier";

export const STELLAR_TESTNET_HORIZON_URL = "https://horizon-testnet.stellar.org";
export const TESTNET_ENVELOPE_SUBMITTER = "AION_X_TESTNET_ENVELOPE_SUBMITTER";

/** Submits an already wallet-signed envelope. This interface has no signing capability. */
export interface TestnetEnvelopeSubmitter { submit(signedEnvelopeXdr: string): Promise<{ hash: string }>; }

@Injectable()
export class HorizonTestnetEnvelopeSubmitter implements TestnetEnvelopeSubmitter {
  private readonly horizon = new Horizon.Server(STELLAR_TESTNET_HORIZON_URL);
  async submit(signedEnvelopeXdr: string): Promise<{ hash: string }> {
    const parsed = TransactionBuilder.fromXdr(signedEnvelopeXdr, Networks.TESTNET);
    if ("innerTransaction" in parsed) throw new Error("FEE_BUMP_NOT_ALLOWED");
    const response = await this.horizon.submitTransaction(parsed);
    return { hash: response.hash.toLowerCase() };
  }
}

const MAX_ENVELOPE_XDR_LENGTH = 100_000;
const HASH_PATTERN = /^[0-9a-f]{64}$/iu;

@Injectable()
export class TestnetPaymentExecutionService {
  private readonly submitter: TestnetEnvelopeSubmitter;
  constructor(
    private readonly prisma: PrismaService,
    private readonly reconciliation: TestnetPaymentReconciliationService,
    @Optional() @Inject(TESTNET_ENVELOPE_SUBMITTER) submitter?: TestnetEnvelopeSubmitter,
  ) { this.submitter = submitter ?? new HorizonTestnetEnvelopeSubmitter(); }

  /** Reserve the exact signed transaction hash atomically before any external submission. */
  async execute(organizationId: string, actorUserId: string, authorizationId: string, signedEnvelopeXdr: unknown) {
    if (typeof signedEnvelopeXdr !== "string" || signedEnvelopeXdr.length === 0 || signedEnvelopeXdr.length > MAX_ENVELOPE_XDR_LENGTH)
      throw new ConflictException("A signed Stellar transaction envelope is required.");
    const authorization = await this.prisma.paymentAuthorizationRequest.findFirst({ where: { id: authorizationId, organizationId } });
    if (!authorization) throw new NotFoundException("Payment authorization not found.");
    if (authorization.status === "EXECUTED") {
      try {
        const parsed = TransactionBuilder.fromXdr(signedEnvelopeXdr, Networks.TESTNET);
        if ("innerTransaction" in parsed || !authorization.stellarTransactionHash ||
            Buffer.from(parsed.hash()).toString("hex").toLowerCase() !== authorization.stellarTransactionHash.toLowerCase())
          throw new Error("transaction mismatch");
      } catch {
        throw new ConflictException("Authorization was already executed with a different transaction.");
      }
      return { status: "EXECUTED", transactionHash: authorization.stellarTransactionHash, authorization };
    }
    if (authorization.status !== "AUTHORIZED" && authorization.status !== "EXECUTING")
      throw new ConflictException("Only an AUTHORIZED payment can be executed. Current status: " + authorization.status + ".");
    if (authorization.status === "AUTHORIZED" && authorization.expiresAt <= new Date())
      throw new ConflictException("Payment authorization has expired.");
    if (authorization.network !== "stellar-testnet" || authorization.assetCode !== "XLM" || !authorization.sourceAddress)
      throw new ConflictException("Only source-bound native XLM Stellar Testnet authorizations are supported.");
    const control = await this.prisma.organizationPaymentControl.findUnique({ where: { organizationId } });
    if (control?.frozen) throw new ConflictException("Emergency payment freeze is active; execution is blocked.");
    let hash: string;
    if (authorization.status === "EXECUTING") {
      // The original envelope was fully verified before the reservation. On retry, require
      // the exact same transaction hash; do not reapply expired timebounds to a claimed tx.
      try {
        const parsed = TransactionBuilder.fromXdr(signedEnvelopeXdr, Networks.TESTNET);
        if ("innerTransaction" in parsed) throw new Error("FEE_BUMP_NOT_ALLOWED");
        hash = Buffer.from(parsed.hash()).toString("hex").toLowerCase();
      } catch {
        throw new ConflictException("Reserved execution retry must use the original signed Stellar envelope.");
      }
    } else {
      const verification = verifySignedStellarTestnetXdr(signedEnvelopeXdr, {
        network: "stellar-testnet", source: authorization.sourceAddress, destination: authorization.recipient,
        amount: authorization.amount.toFixed(7), assetCode: "XLM", expiresAt: authorization.expiresAt.toISOString(),
      }, new Date().toISOString());
      if (!verification.verified) throw new ConflictException("Signed envelope rejected: " + verification.code + ".");
      hash = verification.transactionHash.toLowerCase();
    }
    if (!HASH_PATTERN.test(hash)) throw new ConflictException("Verified transaction hash is invalid.");

    if (authorization.status === "EXECUTING" && authorization.stellarTransactionHash !== hash)
      throw new ConflictException("This authorization is reserved for a different signed transaction. A second payment is blocked.");

    if (authorization.status === "AUTHORIZED") {
      const reservation = await this.prisma.paymentAuthorizationRequest.updateMany({
        where: { id: authorization.id, organizationId, status: "AUTHORIZED", stellarTransactionHash: null, expiresAt: { gt: new Date() } },
        data: { status: "EXECUTING", stellarTransactionHash: hash },
      });
      if (reservation.count !== 1) {
        const current = await this.prisma.paymentAuthorizationRequest.findFirst({ where: { id: authorization.id, organizationId } });
        if (current?.status === "EXECUTED" && current.stellarTransactionHash === hash)
          return { status: "EXECUTED", transactionHash: hash, authorization: current };
        if (current?.status !== "EXECUTING" || current.stellarTransactionHash !== hash)
          throw new ConflictException("Another execution attempt reserved or changed this authorization. No second transaction was submitted.");
      }
    }

    const reconcile = async () => {
      const executed = await this.reconciliation.verify(organizationId, actorUserId, authorization.id, hash);
      return { status: executed?.status ?? "EXECUTING", transactionHash: hash, authorization: executed };
    };

    try {
      const submission = await this.submitter.submit(signedEnvelopeXdr);
      if (!HASH_PATTERN.test(submission.hash) || submission.hash.toLowerCase() !== hash)
        throw new ConflictException("Submitted transaction hash does not match the reserved signed envelope.");
    } catch (error) {
      if (error instanceof ConflictException && error.message.includes("does not match")) throw error;
      try { return await reconcile(); }
      catch {
        throw new ConflictException("Submission outcome is uncertain. Authorization remains locked to transaction " + hash +
          ". Retry only the identical signed envelope or reconcile this exact hash; do not create another payment.");
      }
    }
    try { return await reconcile(); }
    catch {
      throw new ConflictException("Transaction " + hash + " was submitted or may be submitted; reconciliation is pending. " +
        "Retry only the identical signed envelope or verify this exact hash. A different transaction is blocked.");
    }
  }
}
