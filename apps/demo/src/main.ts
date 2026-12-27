import { Asset, Horizon, Networks, Operation, StrKey, TransactionBuilder } from "@stellar/stellar-sdk";
import { isConnected, requestAccess, signMessage as varialSignMessage, signTransaction } from "@stellar/varial-sdk";
import "./style.css";

const HORIZON_URL = "https://horizon-testnet.stellar.org";
const NETWORK_PASSPHRASE = Networks.TESTNET;
const MAX_DEMO_AMOUNT = 1;
const MAX_FEE_STROOPS = 10_000;
const runtimeEnv = (import.meta as ImportMeta & { env: Record<string, string | undefined> }).env;
const walletConnectProjectId = runtimeEnv.VITE_WALLETCONNECT_PROJECT_ID?.trim() ?? "";
const isMobileBrowser = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
let walletProvider: "varial-extension" | "wallet-kit" | null = null;
let walletConnectKitInitialized = false;

async function connectMobileWallet(): Promise<string> {
  if (!walletConnectProjectId) {
    throw new Error("Mobile wallet connection is not configured yet. Set VITE_WALLETCONNECT_PROJECT_ID for the demo, then reload.");
  }
  const [{ StellarWalletsKit }, { defaultModules }, { WalletConnectModule, WalletConnectTargetChain }] = await Promise.all([
    import("@creit.tech/stellar-wallets-kit/sdk"),
    import("@creit.tech/stellar-wallets-kit/modules/utils"),
    import("@creit.tech/stellar-wallets-kit/modules/wallet-connect"),
  ]);
  if (!walletConnectKitInitialized) {
    StellarWalletsKit.init({
      modules: [...defaultModules(), new WalletConnectModule({
        projectId: walletConnectProjectId,
        metadata: {
          name: "AION X",
          description: "Policy-governed Stellar agent payments and wallet identity verification.",
          url: window.location.origin,
          icons: [],
        },
        allowedChains: [WalletConnectTargetChain.TESTNET],
      })],
    });
    StellarWalletsKit.setNetwork(Networks.TESTNET);
    walletConnectKitInitialized = true;
  }
  const connected = await StellarWalletsKit.authModal();
  walletProvider = "wallet-kit";
  return connected.address;
}

type WalletState = { address: string } | null;
type VerifiedPayment = { hash: string; ledger: number; amount: string; destination: string; source: string; apiReconciled?: boolean; apiReconciliationError?: string };
type ApiOrganization = { id: string; name: string; slug: string; role: string };
type ApiAuthorization = { id: string; status: string; expiresAt: string };

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("App root not found");

app.innerHTML = `
  <main class="shell">
    <header class="topbar">
      <a class="brand" href="#"><span class="brand-mark">A</span><span>AION <b>X</b><small>AGENT PAYMENT GUARD</small></span></a>
      <div class="network"><i></i> STELLAR TESTNET</div>
    </header>
    <section class="hero">
      <div class="eyebrow">AUTONOMOUS FINANCE · HUMAN-GOVERNED EXECUTION</div>
      <h1>Let agents propose.<br><span>Let policy decide.</span></h1>
      <p>AION X puts a verifiable control layer between AI agents and blockchain payments. Your wallet keeps the keys. You keep the final say.</p>
      <div class="hero-tags"><span>01 / IDENTIFY</span><span>02 / AUTHORIZE</span><span>03 / SIGN</span><span>04 / VERIFY</span></div>
    </section>
    <section class="workspace">
      <div class="panel request-panel">
        <div class="panel-head"><div><div class="eyebrow">PAYMENT INTENT</div><h2>Agent request</h2></div><span class="step">01</span></div>
        <div class="agent-card"><div class="agent-icon">✳</div><div><b>Procurement Agent</b><small>Agent ID · AION-DEMO-001</small></div><span class="live-dot">DEMO</span></div>
        <div class="backend-box">
          <div class="policy-title"><span>AION X POLICY API</span><span class="policy-state">OPTIONAL LIVE BACKEND</span></div>
          <label for="apiBase">API base URL</label>
          <input id="apiBase" value="http://localhost:3000/v1" spellcheck="false" />
          <div class="credentials-grid">
            <div><label for="apiEmail">Account email</label><input id="apiEmail" type="email" autocomplete="username" placeholder="operator@example.com" /></div>
            <div><label for="apiPassword">Password</label><input id="apiPassword" type="password" autocomplete="current-password" placeholder="API account password" /></div>
          </div>
          <label for="apiMfa">MFA code <span>if enabled</span></label>
          <input id="apiMfa" inputmode="numeric" maxlength="6" placeholder="000000" />
          <button id="connectApi" class="btn secondary">Authenticate with AION X API</button>
          <label for="organization">Organization</label>
          <select id="organization" disabled><option value="">Connect API first</option></select>
          <label for="agentId">Active agent UUID</label>
          <input id="agentId" spellcheck="false" placeholder="UUID of an ACTIVE agent" />
          <div id="apiStatus" class="wallet-state">Not connected — local demo rules only</div>
        </div>
        <label for="destination">Recipient Stellar address</label>
        <input id="destination" autocomplete="off" spellcheck="false" placeholder="G... destination public key" />
        <label for="amount">Amount <span>Native XLM · Testnet only</span></label>
        <div class="amount-wrap"><input id="amount" inputmode="decimal" value="0.5" /><b>XLM</b></div>
        <div class="policy-box">
          <div class="policy-title"><span>POLICY ENGINE</span><span class="policy-state">LOCAL DEMO RULES</span></div>
          <div class="rule"><i></i><span>Testnet network enforced</span><b>ON</b></div>
          <div class="rule"><i></i><span>Maximum payment ≤ 1 XLM</span><b>ON</b></div>
          <div class="rule"><i></i><span>Maximum fee ≤ 10,000 stroops</span><b>ON</b></div>
          <div class="rule"><i></i><span>Human wallet signature required</span><b>ON</b></div>
        </div>
        <button id="connect" class="btn secondary">Connect Varial wallet</button>
        <div id="wallet" class="wallet-state">Wallet not connected</div>
        <button id="linkWallet" class="btn secondary" disabled>Verify & link wallet to account</button>
        <div id="linkStatus" class="wallet-state">Authenticate the AION X API and connect a wallet to link them.</div>
        <button id="execute" class="btn primary" disabled>Run policy checks <span>↗</span></button>
        <p class="fineprint">Demo policy checks run in this browser and are not a production authorization service. Never use real funds.</p>
      </div>
      <div class="panel evidence-panel">
        <div class="panel-head"><div><div class="eyebrow">TRUST & VERIFICATION</div><h2>Execution timeline</h2></div><span class="step">02</span></div>
        <div id="timeline" class="timeline">
          <div class="timeline-item muted"><span class="timeline-icon">01</span><div><b>Wallet identity</b><small>Connect a Testnet wallet to begin</small></div><em>WAITING</em></div>
          <div class="timeline-item muted"><span class="timeline-icon">02</span><div><b>Policy authorization</b><small>Validate amount, address and network</small></div><em>WAITING</em></div>
          <div class="timeline-item muted"><span class="timeline-icon">03</span><div><b>Human signature</b><small>Review and approve in your wallet</small></div><em>WAITING</em></div>
          <div class="timeline-item muted"><span class="timeline-icon">04</span><div><b>Ledger verification</b><small>Independently query Stellar Horizon</small></div><em>WAITING</em></div>
        </div>
        <div id="result" class="result hidden"></div>
        <div class="trust-note"><span>◈</span><p><b>Keys never enter AION X.</b><br>The wallet signs the transaction locally. AION X receives only the signed transaction envelope needed for Testnet submission.</p></div>
      </div>
    </section>
    <footer><span>© AXIS LEDGER LAB LTD · AION X</span><span>OPEN SOURCE · TESTNET DEMO · NOT FOR REAL FUNDS</span></footer>
  </main>
`;

const server = new Horizon.Server(HORIZON_URL);
let wallet: WalletState = null;
let apiToken: string | null = null;
let apiOrganizations: ApiOrganization[] = [];
let busy = false;

const el = <T extends HTMLElement>(id: string) => {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing element: ${id}`);
  return node as T;
};
const connectButton = el<HTMLButtonElement>("connect");
const executeButton = el<HTMLButtonElement>("execute");
const walletLabel = el<HTMLDivElement>("wallet");
const timeline = el<HTMLDivElement>("timeline");
const resultBox = el<HTMLDivElement>("result");
const apiStatus = el<HTMLDivElement>("apiStatus");
const organizationSelect = el<HTMLSelectElement>("organization");
const apiConnectButton = el<HTMLButtonElement>("connectApi");
const linkWalletButton = el<HTMLButtonElement>("linkWallet");
const linkStatus = el<HTMLDivElement>("linkStatus");

function setStep(index: number, state: "done" | "active" | "error", detail: string) {
  const names = ["Wallet identity", "Policy authorization", "Human signature", "Ledger verification"];
  const items = [...timeline.querySelectorAll<HTMLElement>(".timeline-item")];
  const item = items[index];
  if (!item) return;
  item.className = `timeline-item ${state}`;
  const small = item.querySelector("small");
  const status = item.querySelector("em");
  if (small) small.textContent = detail;
  if (status) status.textContent = state === "done" ? "VERIFIED" : state === "error" ? "BLOCKED" : "IN PROGRESS";
  const title = item.querySelector("b");
  if (title) title.textContent = names[index];
}
function showError(message: string) {
  resultBox.classList.remove("hidden", "success");
  resultBox.classList.add("error");
  resultBox.textContent = message;
}
function showSuccess(payment: VerifiedPayment) {
  resultBox.classList.remove("hidden", "error");
  resultBox.classList.add("success");
  resultBox.replaceChildren();

  const heading = document.createElement("div");
  heading.className = "success-head";
  heading.textContent = "✓ PAYMENT VERIFIED ON TESTNET";
  resultBox.append(heading);

  const addRow = (label: string, value: string, tag = "b") => {
    const row = document.createElement("div");
    row.className = "result-row";
    const name = document.createElement("span");
    name.textContent = label;
    const content = document.createElement(tag);
    content.textContent = value;
    row.append(name, content);
    resultBox.append(row);
  };
  addRow("Amount", payment.amount + " XLM");
  addRow("Ledger", String(payment.ledger));
  addRow("Transaction hash", payment.hash, "code");
  if (payment.apiReconciled) addRow("AION X backend", "EXECUTED · independently reconciled");
  else if (payment.apiReconciliationError) addRow("AION X backend", "Ledger verified; API reconciliation pending");

  if (/^[0-9a-f]{64}$/iu.test(payment.hash)) {
    const explorer = document.createElement("a");
    explorer.className = "explorer";
    explorer.target = "_blank";
    explorer.rel = "noreferrer";
    explorer.href = "https://stellar.expert/explorer/testnet/tx/" + payment.hash;
    explorer.textContent = "Open verified transaction ↗";
    resultBox.append(explorer);
  }
}
function validateIntent(destination: string, amountText: string): { amount: string } {
  if (!wallet) throw new Error("Connect a Testnet wallet first.");
  if (!StrKey.isValidEd25519PublicKey(destination)) throw new Error("Recipient must be a valid Stellar public key.");
  if (destination === wallet.address) throw new Error("Recipient cannot be the connected source wallet.");
  if (!/^(?:0|[1-9][0-9]*)(?:\.[0-9]{1,7})?$/u.test(amountText)) throw new Error("Enter a valid amount with up to 7 decimal places.");
  const amount = Number(amountText);
  if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_DEMO_AMOUNT) {
    throw new Error("Demo policy blocked: amount must be greater than 0 and no more than 1 XLM.");
  }
  return { amount: amountText };
}

function apiBaseUrl(): string {
  const raw = el<HTMLInputElement>("apiBase").value.trim().replace(/\/+$/u, "");
  const url = new URL(raw);
  if (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
    throw new Error("Use HTTPS for a remote AION X API. HTTP is allowed only on localhost.");
  }
  return url.toString().replace(/\/$/u, "");
}

apiConnectButton.addEventListener("click", async () => {
  apiConnectButton.disabled = true;
  apiStatus.textContent = "Authenticating…";
  try {
    const base = apiBaseUrl();
    const email = el<HTMLInputElement>("apiEmail").value.trim();
    const password = el<HTMLInputElement>("apiPassword").value;
    const totpCode = el<HTMLInputElement>("apiMfa").value.trim();
    if (!email || password.length < 12) throw new Error("Enter a valid email and a password of at least 12 characters.");
    const loginResponse = await fetch(base + "/auth/login", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, ...(totpCode ? { totpCode } : {}) }),
    });
    const login = await loginResponse.json() as { accessToken?: string; message?: string };
    if (!loginResponse.ok || !login.accessToken) throw new Error(login.message ?? "AION X API authentication failed.");
    const organizationsResponse = await fetch(base + "/auth/organizations", {
      headers: { Authorization: "Bearer " + login.accessToken },
    });
    const organizations = await organizationsResponse.json() as ApiOrganization[] | { message?: string };
    if (!organizationsResponse.ok || !Array.isArray(organizations) || organizations.length === 0) {
      throw new Error(!Array.isArray(organizations) ? organizations.message ?? "No organizations available." : "Your account has no organization membership.");
    }
    apiToken = login.accessToken;
    apiOrganizations = organizations;
    organizationSelect.replaceChildren();
    for (const org of organizations) {
      const option = document.createElement("option");
      option.value = org.id;
      option.textContent = org.name + " · " + org.role;
      organizationSelect.append(option);
    }
    organizationSelect.disabled = false;
    apiStatus.textContent = "Authenticated · " + organizations.length + " organization(s) available";
    apiStatus.classList.add("connected");
    linkWalletButton.disabled = !wallet;
    linkStatus.textContent = wallet ? "Ready to verify wallet ownership." : "Now connect your Varial wallet to continue.";
    el<HTMLInputElement>("apiPassword").value = "";
    el<HTMLInputElement>("apiMfa").value = "";
  } catch (error) {
    apiToken = null;
    apiOrganizations = [];
    organizationSelect.disabled = true;
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Connect API first";
    organizationSelect.replaceChildren(placeholder);
    apiStatus.textContent = error instanceof Error ? error.message : "API connection failed.";
    apiStatus.classList.remove("connected");
  } finally {
    apiConnectButton.disabled = false;
  }
});

async function signWalletTransaction(xdr: string, address: string): Promise<{ signedTxXdr?: string; signerAddress?: string }> {
  if (walletProvider === "wallet-kit") {
    const { StellarWalletsKit } = await import("@creit.tech/stellar-wallets-kit/sdk");
    const result = await StellarWalletsKit.signTransaction(xdr, {
      address,
      networkPassphrase: NETWORK_PASSPHRASE,
    });
    return { signedTxXdr: result.signedTxXdr, signerAddress: result.signerAddress };
  }
  const result = await signTransaction(xdr, { networkPassphrase: NETWORK_PASSPHRASE, address });
  if (result.error) throw new Error(result.error.message);
  return { signedTxXdr: result.signedTxXdr ?? undefined, signerAddress: result.signerAddress };
}

function signatureToBase64(signature: string | Uint8Array | null): string | undefined {
  if (!signature) return undefined;
  if (typeof signature === "string") return signature;
  let binary = "";
  for (const byte of signature) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function signWalletLinkMessage(message: string, address: string): Promise<{ signedMessage?: string; signerAddress?: string }> {
  if (walletProvider === "wallet-kit") {
    const { StellarWalletsKit } = await import("@creit.tech/stellar-wallets-kit/sdk");
    const result = await StellarWalletsKit.signMessage(message, {
      address,
      networkPassphrase: NETWORK_PASSPHRASE,
    });
    return { signedMessage: result.signedMessage, signerAddress: result.signerAddress };
  }
  const result = await varialSignMessage(message, { address });
  if (result.error) throw new Error(result.error.message);
  return { signedMessage: signatureToBase64(result.signedMessage), signerAddress: result.signerAddress };
}

linkWalletButton.addEventListener("click", async () => {
  if (!apiToken || !wallet || linkWalletButton.disabled) return;
  linkWalletButton.disabled = true;
  linkStatus.textContent = "Requesting a one-time account-bound challenge…";
  try {
    const base = apiBaseUrl();
    const organizationId = organizationSelect.value;
    if (!organizationId || !apiOrganizations.some((org) => org.id === organizationId)) {
      throw new Error("Select an authenticated AION X organization first.");
    }
    const headers = {
      "Content-Type": "application/json",
      Authorization: "Bearer " + apiToken,
      "X-Organization-Id": organizationId,
    };
    const challengeResponse = await fetch(base + "/wallet-links/challenges", {
      method: "POST",
      headers,
      body: JSON.stringify({ publicAddress: wallet.address, network: "stellar-testnet" }),
    });
    const challenge = await challengeResponse.json() as { message?: string; expiresAt?: string; messageError?: string };
    if (!challengeResponse.ok || !challenge.message) {
      throw new Error(challenge.messageError ?? "AION X could not create the wallet-link challenge.");
    }
    linkStatus.textContent = "Review the account-link message and approve its signature in your wallet. This does not move funds.";
    const signed = await signWalletLinkMessage(challenge.message, wallet.address);
    if (!signed.signedMessage || signed.signerAddress !== wallet.address) {
      throw new Error("Wallet message signature identity mismatch.");
    }
    const verifyResponse = await fetch(base + "/wallet-links/verify", {
      method: "POST",
      headers,
      body: JSON.stringify({ message: challenge.message, signature: signed.signedMessage }),
    });
    const linked = await verifyResponse.json() as { status?: string; publicAddress?: string; message?: string };
    if (!verifyResponse.ok || linked.status !== "VERIFIED" || linked.publicAddress !== wallet.address) {
      throw new Error(linked.message ?? "AION X did not verify the wallet link.");
    }
    linkStatus.textContent = "Verified and linked to the selected AION X account · " + wallet.address.slice(0, 8) + "…" + wallet.address.slice(-6);
    linkStatus.classList.add("connected");
  } catch (error) {
    linkStatus.textContent = error instanceof Error ? error.message : "Wallet linking failed.";
    linkStatus.classList.remove("connected");
  } finally {
    linkWalletButton.disabled = !apiToken || !wallet;
  }
});

connectButton.addEventListener("click", async () => {
  connectButton.disabled = true;
  try {
    let address: string;
    if (isMobileBrowser) {
      address = await connectMobileWallet();
    } else {
      const connected = await isConnected();
      if (!connected.isConnected) throw new Error("Varial wallet not detected. Install the Stellar Varial browser extension or connect from a mobile browser with WalletConnect enabled.");
      const access = await requestAccess();
      if (access.error) throw new Error(access.error.message);
      address = access.address;
      walletProvider = "varial-extension";
    }
    if (!address || !StrKey.isValidEd25519PublicKey(address)) throw new Error("Wallet returned an invalid public address.");
    await server.loadAccount(address);
    wallet = { address };
    linkWalletButton.disabled = !apiToken;
    linkStatus.textContent = apiToken ? "Ready to verify wallet ownership." : "Authenticate the AION X API to link this wallet to your account.";
    walletLabel.textContent = `Connected · ${address.slice(0, 8)}…${address.slice(-6)} · Testnet · ${walletProvider === "wallet-kit" ? "Stellar Wallets Kit" : "Varial"}`;
    walletLabel.classList.add("connected");
    executeButton.disabled = false;
    setStep(0, "done", "Wallet address confirmed against Stellar Testnet");
  } catch (error) {
    showError(error instanceof Error ? error.message : "Wallet connection failed.");
  } finally {
    connectButton.disabled = false;
  }
});

executeButton.addEventListener("click", async () => {
  if (busy || !wallet) return;
  busy = true;
  executeButton.disabled = true;
  resultBox.classList.add("hidden");
  let currentStep = 1;
  let apiAuthorizationId: string | null = null;
  try {
    const destination = el<HTMLInputElement>("destination").value.trim();
    const amountText = el<HTMLInputElement>("amount").value.trim();
    const { amount } = validateIntent(destination, amountText);
    setStep(1, "active", apiToken ? "Requesting server-side policy authorization" : "Checking local demo policy constraints");
    if (apiToken) {
      const organizationId = organizationSelect.value;
      const agentId = el<HTMLInputElement>("agentId").value.trim();
      if (!organizationId || !apiOrganizations.some((org) => org.id === organizationId)) throw new Error("Select a valid organization.");
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(agentId)) throw new Error("Enter the UUID of an ACTIVE AION X agent.");
      const base = apiBaseUrl();
      const policyResponse = await fetch(base + "/organizations/current/payment-authorizations", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + apiToken, "X-Organization-Id": organizationId },
        body: JSON.stringify({
          agentId, idempotencyKey: "aion-demo-" + crypto.randomUUID(),
          amount, assetCode: "XLM", network: "stellar-testnet", recipient: destination, sourceAddress: wallet.address,
        }),
      });
      const authorization = await policyResponse.json() as ApiAuthorization & { message?: string };
      if (!policyResponse.ok) throw new Error(authorization.message ?? "AION X policy engine rejected the request.");
      apiAuthorizationId = authorization.id;
      if (authorization.status !== "AUTHORIZED") {
        throw new Error("AION X authorization status: " + authorization.status + ". Obtain separate approval in the AION X API before retrying.");
      }
      setStep(1, "done", "AION X API authorized source wallet, recipient, amount and Testnet policy");
    } else {
      setStep(1, "done", "Local demo rules passed; no backend authorization was requested");
    }

    const fee = await server.fetchBaseFee();
    if (!Number.isFinite(fee) || fee > MAX_FEE_STROOPS) throw new Error("Network fee exceeds the demo policy ceiling.");
    const sourceAccount = await server.loadAccount(wallet.address);
    const transaction = new TransactionBuilder(sourceAccount, {
      fee: String(fee),
      networkPassphrase: NETWORK_PASSPHRASE,
    })
      .addOperation(Operation.payment({ destination, asset: Asset.native(), amount }))
      .setTimeout(180)
      .build();
    const unsignedXdr = transaction.toXDR();
    if (!apiToken) setStep(1, "done", "Amount, destination, fee and Testnet constraints passed locally");
    currentStep = 2;
    setStep(2, "active", "Waiting for explicit wallet approval");
    const signed = await signWalletTransaction(unsignedXdr, wallet.address);
    if (!signed.signedTxXdr || (signed.signerAddress && signed.signerAddress !== wallet.address)) throw new Error("Wallet signature identity mismatch.");
    setStep(2, "done", "Signed by the connected wallet; no secret key exposed");
    const signedTransaction = TransactionBuilder.fromXDR(signed.signedTxXdr, NETWORK_PASSPHRASE);
    if ("innerTransaction" in signedTransaction) throw new Error("Fee-bump envelopes are not permitted by the demo policy.");
    const signedView = signedTransaction as unknown as {
      source: string; networkPassphrase: string; fee: string; signatures: unknown[];
      operations: Array<{ type: string; destination?: string; amount?: string; asset?: { isNative?: () => boolean } }>;
    };
    const signedOperation = signedView.operations[0];
    if (
      signedView.networkPassphrase !== NETWORK_PASSPHRASE ||
      signedView.source !== wallet.address ||
      signedView.operations.length !== 1 ||
      signedOperation?.type !== "payment" ||
      signedOperation.destination !== destination ||
      signedOperation.amount !== amount ||
      signedOperation.asset?.isNative?.() !== true ||
      signedView.signatures.length === 0 ||
      !/^\d+$/u.test(signedView.fee) ||
      Number(signedView.fee) > MAX_FEE_STROOPS ||
      Array.from(signedTransaction.hash()).join(",") !== Array.from(transaction.hash()).join(",")
    ) throw new Error("Signed XDR does not match the approved source, destination, amount, asset, network or fee policy.");
    const submission = await server.submitTransaction(signedTransaction);
    currentStep = 3;
    setStep(3, "active", "Submission accepted; querying the ledger record");
    const record = await server.transactions().transaction(submission.hash).call();
    const operations = await server.operations().forTransaction(submission.hash).call();
    const payment = operations.records.find((op: any) => op.type === "payment") as any;
    if (
      record.hash !== submission.hash ||
      record.successful !== true ||
      !record.ledger ||
      record.source_account !== wallet.address ||
      !payment ||
      payment.from !== wallet.address ||
      payment.to !== destination ||
      payment.amount !== amount ||
      payment.asset_type !== "native"
    ) throw new Error("Independent ledger verification did not match the requested payment intent.");
    setStep(3, "done", "Horizon transaction and payment operation match the intent");
    let apiReconciled = false;
    let apiReconciliationError: string | undefined;
    if (apiToken && apiAuthorizationId) {
      try {
        const reconciliationResponse = await fetch(apiBaseUrl() + "/organizations/current/payment-authorizations/" + encodeURIComponent(apiAuthorizationId) + "/verify-testnet", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + apiToken, "X-Organization-Id": organizationSelect.value },
          body: JSON.stringify({ transactionHash: record.hash }),
        });
        const reconciliation = await reconciliationResponse.json() as { status?: string; message?: string };
        if (!reconciliationResponse.ok || reconciliation.status !== "EXECUTED") throw new Error(reconciliation.message ?? "Backend did not confirm EXECUTED status.");
        apiReconciled = true;
      } catch (error) {
        apiReconciliationError = error instanceof Error ? error.message : "Backend reconciliation failed.";
      }
    }
    showSuccess({ hash: record.hash, ledger: record.ledger_attr, amount, destination, source: wallet.address, apiReconciled, apiReconciliationError });
  } catch (error) {
    setStep(currentStep, "error", error instanceof Error ? error.message : "Execution stopped");
    showError(error instanceof Error ? error.message : "Payment flow failed. No success is claimed.");
  } finally {
    busy = false;
    executeButton.disabled = !wallet;
  }
});
