import {
  Account,
  Asset,
  BASE_FEE,
  Horizon,
  Networks,
  Operation,
  StrKey,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import { StellarPaymentIntent } from "./stellar-payment-boundary";

export const STELLAR_TESTNET_HORIZON_URL = "https://horizon-testnet.stellar.org";

export type UnsignedStellarPayment = {
  network: "stellar-testnet";
  sourceAccount: string;
  destination: string;
  assetCode: string;
  assetIssuer: string;
  amount: string;
  transactionHash: string;
  envelopeXdr: string;
  signed: false;
};

export type StellarAccountSnapshot = {
  accountId: string;
  sequence: string;
  balances: Array<{
    assetType: string;
    assetCode?: string;
    assetIssuer?: string;
    balance: string;
  }>;
};

type AccountLoader = Pick<Horizon.Server, "loadAccount">;

/**
 * Testnet-only gateway.
 * It can read public account state and construct an unsigned transaction envelope.
 * It cannot sign, submit, fund accounts or access secret keys.
 */
export class StellarTestnetGateway {
  constructor(private readonly horizon: AccountLoader = new Horizon.Server(STELLAR_TESTNET_HORIZON_URL)) {}

  async getAccountSnapshot(accountId: string): Promise<StellarAccountSnapshot> {
    if (!StrKey.isValidEd25519PublicKey(accountId)) {
      throw new Error("INVALID_STELLAR_ACCOUNT");
    }
    const account = await this.horizon.loadAccount(accountId);
    return {
      accountId: account.accountId(),
      sequence: account.sequenceNumber(),
      balances: account.balances.map((balance) => ({
        assetType: balance.asset_type,
        ...("asset_code" in balance ? { assetCode: balance.asset_code } : {}),
        ...("asset_issuer" in balance ? { assetIssuer: balance.asset_issuer } : {}),
        balance: balance.balance,
      })),
    };
  }

  async buildUnsignedPayment(intent: StellarPaymentIntent): Promise<UnsignedStellarPayment> {
    if (
      intent.network !== "stellar-testnet" ||
      !StrKey.isValidEd25519PublicKey(intent.walletId) ||
      !StrKey.isValidEd25519PublicKey(intent.destination) ||
      !StrKey.isValidEd25519PublicKey(intent.asset.issuer) ||
      !/^[A-Z0-9]{1,12}$/u.test(intent.asset.code) ||
      !/^(0|[1-9][0-9]*)(\.[0-9]{1,7})?$/u.test(intent.amount) ||
      !/[1-9]/u.test(intent.amount)
    ) {
      throw new Error("INVALID_TESTNET_PAYMENT_INTENT");
    }

    const source = await this.horizon.loadAccount(intent.walletId);
    if (source.accountId() !== intent.walletId) {
      throw new Error("SOURCE_ACCOUNT_MISMATCH");
    }

    const asset = new Asset(intent.asset.code, intent.asset.issuer);
    const transaction = new TransactionBuilder(source, {
      fee: BASE_FEE,
      networkPassphrase: Networks.TESTNET,
    })
      .addOperation(
        Operation.payment({
          destination: intent.destination,
          asset,
          amount: intent.amount,
        }),
      )
      .setTimeout(30)
      .build();

    return {
      network: "stellar-testnet",
      sourceAccount: intent.walletId,
      destination: intent.destination,
      assetCode: intent.asset.code,
      assetIssuer: intent.asset.issuer,
      amount: intent.amount,
      transactionHash: Buffer.from(transaction.hash()).toString("hex"),
      envelopeXdr: transaction.toXDR(),
      signed: false,
    };
  }
}
