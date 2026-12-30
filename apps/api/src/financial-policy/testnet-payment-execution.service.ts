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

  /** Verify wallet-signed XDR, submit it to Stellar Testnet, then independently reconcile Horizon evidence. */
  async execute(organizationId: string, actorUserId: string, authorizationId: string, signedEnvelopeXdr: unknown) {
    if (typeof signedEnvelopeXdr !== "string" || signedEnvelopeXdr.length === 0 || signedEnvelopeXdr.length > MAX_ENVELOPE_XDR_LENGTH)
      throw new ConflictException("A signed Stellar transaction envelope is required.");
    const authorization = await this.prisma.paymentAuthorizationRequest.findFirst({ where: { id: authorizationId, organizationId } });
    if (!authorization) throw new NotFoundException("Payment authorization not found.");
    if (authorization.status === "EXECUTED")
      return { status: "EXECUTED", transactionHash: authorization.stellarTransactionHash, authorization };
    if (authorization.status !== "AUTHORIZED")
      throw new ConflictException("Only an AUTHORIZED payment can be executed. Current status: " + authorization.status + ".");
    if (authorization.expiresAt <= new Date()) throw new ConflictException("Payment authorization has expired.");
    if (authorization.network !== "stellar-testnet" || authorization.assetCode !== "XLM" || !authorization.sourceAddress)
      throw new ConflictException("Only source-bound native XLM Stellar Testnet authorizations are supported.");
    const control = await this.prisma.organizationPaymentControl.findUnique({ where: { organizationId } });
    if (control?.frozen) throw new ConflictException("Emergency payment freeze is active; execution is blocked.");
    const verification = verifySignedStellarTestnetXdr(signedEnvelopeXdr, {
      network: "stellar-testnet", source: authorization.sourceAddress, destination: authorization.recipient,
      amount: authorization.amount.toFixed(7), assetCode: "XLM", expiresAt: authorization.expiresAt.toISOString(),
    }, new Date().toISOString());
    if (!verification.verified) throw new ConflictException("Signed envelope rejected: " + verification.code + ".");
    const reconcile = async (hash: string) => {
      const executed = await this.reconciliation.verify(organizationId, actorUserId, authorization.id, hash);
      return { status: executed?.status ?? "EXECUTED", transactionHash: hash, authorization: executed };
    };
    let submission: { hash: string };
    try { submission = await this.submitter.submit(signedEnvelopeXdr); }
    catch {
      try { return await reconcile(verification.transactionHash); }
      catch { throw new ConflictException("Stellar Testnet rejected the signed transaction. It was not executed."); }
    }
    if (!HASH_PATTERN.test(submission.hash) || submission.hash.toLowerCase() !== verification.transactionHash.toLowerCase())
      throw new ConflictException("Submitted transaction hash does not match the verified envelope.");
    try { return await reconcile(submission.hash); }
    catch {
      throw new ConflictException("Transaction " + submission.hash + " was submitted to Stellar Testnet but reconciliation is pending. " +
        "Retry with verify-testnet using this hash; do not submit another payment.");
    }
  }
}
