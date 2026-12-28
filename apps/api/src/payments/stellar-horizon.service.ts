import { Injectable } from "@nestjs/common";
import { Horizon } from "@stellar/stellar-sdk";

const TESTNET_HORIZON_URL = "https://horizon-testnet.stellar.org";

@Injectable()
export class StellarHorizonService {
  private readonly server = new Horizon.Server(TESTNET_HORIZON_URL);

  getTransaction(hash: string) {
    return this.server.transactions().transaction(hash).call();
  }

  getOperations(hash: string) {
    return this.server.operations().forTransaction(hash).call();
  }
}
