import { SignClient } from "@walletconnect/sign-client";
import { WalletConnectModal } from "@walletconnect/modal";
import type { SessionTypes } from "@walletconnect/types";
import type { ModuleInterface, ModuleType, WalletNetwork } from "@creit.tech/stellar-wallets-kit";

const TESTNET_CHAIN = "stellar:testnet";
const PUBLIC_CHAIN = "stellar:pubnet";
const SIGN_XDR = "stellar_signXDR";
const SIGN_MESSAGE = "stellar_signMessage";

type SignClientInstance = Awaited<ReturnType<typeof SignClient.init>>;

declare global {
  interface Window {
    stellar?: { provider?: string; platform?: string; version?: string };
  }
}

/**
 * Minimal WalletConnect adapter for the AION X demo.
 * It deliberately supports only Stellar Testnet signing and message signing.
 * The wallet retains its keys; AION X receives only signatures/XDR.
 */
export class AionWalletConnectModule implements ModuleInterface {
  readonly moduleType: ModuleType = "BRIDGE_WALLET" as ModuleType;
  readonly productId = "wallet_connect";
  readonly productName = "WalletConnect (Stellar Testnet)";
  readonly productUrl = "https://walletconnect.com/";
  readonly productIcon = "https://stellar.creit.tech/wallet-icons/walletconnect.png";

  private readonly clientPromise: Promise<SignClientInstance>;
  private readonly modal: WalletConnectModal;
  private activeTopic: string | null = null;

  constructor(projectId: string, metadata: { name: string; description: string; url: string; icons: string[] }) {
    this.modal = new WalletConnectModal({ projectId });
    this.clientPromise = SignClient.init({ projectId, metadata }).then((client) => {
      client.on("session_delete", ({ topic }) => {
        if (this.activeTopic === topic) this.activeTopic = null;
      });
      return client;
    });
  }

  async isAvailable(): Promise<boolean> {
    return true;
  }

  async isPlatformWrapper(): Promise<boolean> {
    return window.stellar?.platform === "mobile" &&
      (window.stellar?.provider === "freighter" || window.stellar?.provider === "varial");
  }

  private async activeSession(address?: string): Promise<SessionTypes.Struct> {
    const client = await this.clientPromise;
    const sessions = client.session.values;
    const session = sessions.find((candidate) => {
      if (this.activeTopic && candidate.topic === this.activeTopic) return true;
      if (!address) return false;
      return candidate.namespaces.stellar?.accounts.some((account) => account.split(":")[2] === address) ?? false;
    }) ?? sessions[0];

    if (session) {
      this.activeTopic = session.topic;
      return session;
    }

    const { uri, approval } = await client.connect({
      requiredNamespaces: {
        stellar: { methods: [SIGN_XDR], chains: [TESTNET_CHAIN], events: [] },
      },
      optionalNamespaces: {
        stellar: { methods: [SIGN_MESSAGE], chains: [TESTNET_CHAIN], events: [] },
      },
    });

    if (uri) this.modal.openModal({ uri });
    try {
      const connected = await approval();
      this.activeTopic = connected.topic;
      return connected;
    } finally {
      this.modal.closeModal();
    }
  }

  async getAddress(): Promise<{ address: string }> {
    const session = await this.activeSession();
    const account = session.namespaces.stellar?.accounts.find((value) => value.startsWith(TESTNET_CHAIN + ":"));
    const address = account?.split(":")[2];
    if (!address) throw new Error("WalletConnect did not return a Stellar Testnet account.");
    return { address };
  }

  async signTransaction(xdr: string, opts?: { networkPassphrase?: string; address?: string }): Promise<{ signedTxXdr: string }> {
    if (opts?.networkPassphrase && opts.networkPassphrase !== "Test SDF Network ; September 2015") {
      throw new Error("AION X demo accepts Stellar Testnet signing only.");
    }
    const session = await this.activeSession(opts?.address);
    const result = await (await this.clientPromise).request<{ signedXDR: string }>({
      topic: session.topic,
      chainId: TESTNET_CHAIN,
      request: { method: SIGN_XDR, params: { xdr } },
    });
    if (!result?.signedXDR) throw new Error("WalletConnect returned no signed transaction.");
    return { signedTxXdr: result.signedXDR };
  }

  async signMessage(message: string, opts?: { networkPassphrase?: string; address?: string }): Promise<{ signedMessage: string }> {
    if (opts?.networkPassphrase && opts.networkPassphrase !== "Test SDF Network ; September 2015") {
      throw new Error("AION X demo accepts Stellar Testnet message signing only.");
    }
    const session = await this.activeSession(opts?.address);
    const result = await (await this.clientPromise).request<{ signature: string }>({
      topic: session.topic,
      chainId: TESTNET_CHAIN,
      request: { method: SIGN_MESSAGE, params: { message } },
    });
    if (!result?.signature) throw new Error("WalletConnect returned no message signature.");
    return { signedMessage: result.signature };
  }

  async signAuthEntry(): Promise<{ signedAuthEntry: string }> {
    throw new Error("WalletConnect auth-entry signing is not enabled in this demo.");
  }

  async getNetwork(): Promise<{ network: string; networkPassphrase: string }> {
    return { network: "TESTNET", networkPassphrase: "Test SDF Network ; September 2015" };
  }

  async disconnect(): Promise<void> {
    const client = await this.clientPromise;
    for (const session of client.session.values) {
      await client.disconnect({ topic: session.topic, reason: { code: 6000, message: "Disconnected by user" } });
    }
    this.activeTopic = null;
  }
}
