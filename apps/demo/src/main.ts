import { Asset, Horizon, Memo, Networks, Operation, StrKey, TransactionBuilder } from "@stellar/stellar-sdk";
import { isConnected, requestAccess, signMessage as varialSignMessage, signTransaction } from "@stellar/varial-sdk";
import "./style.css";

const HORIZON_URL = "https://horizon-testnet.stellar.org";
const NETWORK_PASSPHRASE = Networks.TESTNET;
const MAX_DEMO_AMOUNT = 1;
const MAX_FEE_STROOPS = 10_000;
const runtimeEnv = (import.meta as ImportMeta & { env: Record<string, string | undefined> }).env;
const walletConnectProjectId = runtimeEnv.VITE_WALLETCONNECT_PROJECT_ID?.trim() ?? "";
const isIPadOS = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
const isMobileBrowser = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || isIPadOS;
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
          description: "AION X wallet identity verification and user-approved Stellar Testnet payment demo.",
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
type VerifiedPayment = { hash: string; ledger: number; amount: string; destination: string; source: string };
type ApiOrganization = { id: string; name: string; slug: string; role: string };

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
        <div class="agent-card"><div class="agent-icon">✳</div><div><b>Registered AION Agent</b><small>Agent identity authenticated by scoped API credential</small></div><span class="live-dot">DEMO</span></div>
        <div class="backend-box">
          <div class="policy-title"><span>AION X ACCOUNT & WALLET LINK</span><span class="policy-state">WALLET IDENTITY API</span></div>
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
          <div id="apiStatus" class="wallet-state">Optional account API — not connected</div>
        </div>
        <label for="destination">Recipient Stellar address</label>
        <input id="destination" autocomplete="off" spellcheck="false" placeholder="G... destination public key" />
        <label for="amount">Amount <span>Native XLM · Testnet only</span></label>
        <div class="amount-wrap"><input id="amount" inputmode="decimal" value="0.5" /><b>XLM</b></div>
        <button id="connect" class="btn secondary">Connect Varial wallet</button>
        <div id="wallet" class="wallet-state">Wallet not connected</div>
        <button id="linkWallet" class="btn secondary" disabled>Verify & link wallet to account</button>
        <div id="linkStatus" class="wallet-state">Authenticate the AION X API and connect a wallet to link them.</div>
        <div class="backend-box governed-box">
          <div class="policy-title"><span>SERVER-SIDE PAYMENT GOVERNANCE</span><span class="policy-state">AION API</span></div>
          <label for="agentId">Registered AION Agent ID <span>UUID</span></label>
          <input id="agentId" spellcheck="false" placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" />
          <button id="issueAgentCredential" class="btn secondary">Issue scoped agent credential (ADMIN)</button>
          <label for="agentCredentialToken">Agent credential <span>shown once · keep secret</span></label>
          <input id="agentCredentialToken" type="password" autocomplete="off" spellcheck="false" placeholder="Issue or paste aionx_agent_… token" />
          <div id="agentCredentialStatus" class="wallet-state">Agent credential is restricted to payment-intent creation.</div>
          <button id="createIntent" class="btn secondary">Send agent-originated payment request</button>
          <div id="intentStatus" class="wallet-state">Create an intent under an enabled server-side policy.</div>
          <div id="intentDetails" class="intent-details">No governed payment intent loaded.</div>
          <div class="approver-box">
            <div class="policy-title"><span>DISTINCT OWNER APPROVAL</span><span class="policy-state">SEPARATE USER</span></div>
            <label for="approverEmail">Approver account email</label>
            <input id="approverEmail" type="email" autocomplete="username" placeholder="owner@example.com" />
            <label for="approverPassword">Approver password</label>
            <input id="approverPassword" type="password" autocomplete="current-password" placeholder="Separate OWNER account password" />
            <label for="approverMfa">Approver MFA code <span>if enabled</span></label>
            <input id="approverMfa" inputmode="numeric" maxlength="6" placeholder="000000" />
            <button id="connectApprover" class="btn secondary">Authenticate distinct OWNER</button>
            <div id="approverStatus" class="wallet-state">Required only when policy requests human approval.</div>
            <button id="approveIntent" class="btn secondary" disabled>Approve pending intent</button>
          </div>
          <button id="signGovernedIntent" class="btn primary" disabled>Wallet sign · reserve · broadcast · reconcile <span>↗</span></button>
          <button id="refreshIntent" class="btn secondary" disabled>Refresh intent status</button>
        </div>
        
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
let approverToken: string | null = null;
let agentCredentialToken: string | null = null;
let currentIntent: { id: string; status: string; amount: string; recipient: string; assetId: string; memo?: string | null; transactionHash?: string | null; decisionReason?: string } | null = null;
let busy = false;

const el = <T extends HTMLElement>(id: string) => {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing element: ${id}`);
  return node as T;
};

// Build-time public API origin; local development remains convenient by default.
const configuredApiBase = runtimeEnv.VITE_API_BASE_URL?.trim();
el<HTMLInputElement>("apiBase").value = configuredApiBase || "http://localhost:3000/v1";
const connectButton = el<HTMLButtonElement>("connect");
const walletLabel = el<HTMLDivElement>("wallet");
const timeline = el<HTMLDivElement>("timeline");
const resultBox = el<HTMLDivElement>("result");
const apiStatus = el<HTMLDivElement>("apiStatus");
const organizationSelect = el<HTMLSelectElement>("organization");
const apiConnectButton = el<HTMLButtonElement>("connectApi");
const linkWalletButton = el<HTMLButtonElement>("linkWallet");
const linkStatus = el<HTMLDivElement>("linkStatus");
const createIntentButton = el<HTMLButtonElement>("createIntent");
const issueAgentCredentialButton = el<HTMLButtonElement>("issueAgentCredential");
const agentCredentialStatus = el<HTMLDivElement>("agentCredentialStatus");
const approveIntentButton = el<HTMLButtonElement>("approveIntent");
const signGovernedButton = el<HTMLButtonElement>("signGovernedIntent");
const refreshIntentButton = el<HTMLButtonElement>("refreshIntent");
const intentStatus = el<HTMLDivElement>("intentStatus");
const intentDetails = el<HTMLDivElement>("intentDetails");
const approverStatus = el<HTMLDivElement>("approverStatus");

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
    if (!signed.signedMessage || (signed.signerAddress && signed.signerAddress !== wallet.address)) {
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
    setStep(0, "done", "Wallet address confirmed against Stellar Testnet");
  } catch (error) {
    showError(error instanceof Error ? error.message : "Wallet connection failed.");
  } finally {
    connectButton.disabled = false;
  }
});

function selectedOrganizationId(): string {
  const id = organizationSelect.value;
  if (!apiToken || !id || !apiOrganizations.some((org) => org.id === id)) {
    throw new Error("Authenticate the AION X API and select an organization first.");
  }
  return id;
}

function apiHeaders(token = apiToken): Record<string, string> {
  if (!token) throw new Error("AION X API authentication is required.");
  return {
    "Content-Type": "application/json",
    Authorization: "Bearer " + token,
    "X-Organization-Id": selectedOrganizationId(),
  };
}

async function apiJson<T>(path: string, init: RequestInit = {}, token = apiToken): Promise<T> {
  const response = await fetch(apiBaseUrl() + path, {
    ...init,
    headers: { ...apiHeaders(token), ...(init.headers ?? {}) },
  });
  const payload = await response.json().catch(() => ({})) as T & { message?: string };
  if (!response.ok) throw new Error(payload.message ?? "AION X API request failed (" + response.status + ").");
  return payload;
}

function renderIntent(intent: NonNullable<typeof currentIntent>) {
  currentIntent = intent;
  intentDetails.replaceChildren();
  const rows: Array<[string, string]> = [
    ["Intent ID", intent.id],
    ["Status", intent.status],
    ["Amount", intent.amount + " " + intent.assetId],
    ["Recipient", intent.recipient],
    ["Policy decision", intent.decisionReason ?? "—"],
    ["Reserved transaction", intent.transactionHash ?? "Not yet signed"],
  ];
  for (const [label, value] of rows) {
    const row = document.createElement("div");
    row.className = "intent-row";
    const key = document.createElement("span");
    key.textContent = label;
    const val = document.createElement("b");
    val.textContent = value;
    row.append(key, val);
    intentDetails.append(row);
  }
  intentStatus.textContent = "Server-side status · " + intent.status;
  approveIntentButton.disabled = intent.status !== "PENDING_HUMAN_APPROVAL" || !approverToken;
  signGovernedButton.disabled = !wallet || !apiToken ||
    !["READY_FOR_OWNER_SIGNATURE", "OWNER_APPROVED"].includes(intent.status);
  refreshIntentButton.disabled = false;
}

async function refreshCurrentIntent() {
  if (!currentIntent) return;
  if (currentIntent.status === "SIGNED") {
    try {
      const reconciled = await apiJson<NonNullable<typeof currentIntent>>(
        "/organizations/current/payment-intents/" + encodeURIComponent(currentIntent.id) + "/reconcile",
        { method: "POST" },
      );
      renderIntent(reconciled);
    } catch (error) {
      // A signed transaction can be submitted but not yet indexed; keep the reservation and allow retry.
      intentStatus.textContent = error instanceof Error
        ? "Reconciliation pending · " + error.message
        : "Reconciliation pending; the signed hash remains reserved.";
    }
  }
  const intents = await apiJson<Array<NonNullable<typeof currentIntent>>>("/organizations/current/payment-intents?take=100");
  const latest = intents.find((item) => item.id === currentIntent?.id);
  if (!latest) throw new Error("The current payment intent was not found in this organization.");
  renderIntent(latest);
}

issueAgentCredentialButton.addEventListener("click", async () => {
  issueAgentCredentialButton.disabled = true;
  agentCredentialStatus.textContent = "Issuing a scoped credential…";
  try {
    const agentId = el<HTMLInputElement>("agentId").value.trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(agentId)) {
      throw new Error("Enter the registered AION Agent UUID first.");
    }
    const issued = await apiJson<{ token: string; expiresAt: string; scopes: string[] }>(
      "/organizations/current/agents/" + encodeURIComponent(agentId) + "/credentials",
      { method: "POST", body: JSON.stringify({ label: "AION X governed demo agent", expiresInDays: 1 }) },
    );
    agentCredentialToken = issued.token;
    el<HTMLInputElement>("agentCredentialToken").value = issued.token;
    agentCredentialStatus.textContent = "Credential issued once · expires " + new Date(issued.expiresAt).toLocaleString() +
      " · scope " + issued.scopes.join(", ") + ". Copy it securely; the API stores only its digest.";
  } catch (error) {
    agentCredentialToken = null;
    agentCredentialStatus.textContent = error instanceof Error ? error.message : "Agent credential issuance failed.";
  } finally {
    issueAgentCredentialButton.disabled = false;
  }
});

createIntentButton.addEventListener("click", async () => {
  createIntentButton.disabled = true;
  try {
    const destination = el<HTMLInputElement>("destination").value.trim();
    const amountText = el<HTMLInputElement>("amount").value.trim();
    if (!StrKey.isValidEd25519PublicKey(destination)) throw new Error("Enter a valid Stellar recipient address.");
    if (!/^(?:0|[1-9][0-9]*)(?:\.[0-9]{1,7})?$/u.test(amountText) || Number(amountText) <= 0) {
      throw new Error("Enter a positive amount with up to seven decimal places.");
    }
    const agentId = el<HTMLInputElement>("agentId").value.trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(agentId)) {
      throw new Error("Enter the registered AION Agent UUID.");
    }
    const token = el<HTMLInputElement>("agentCredentialToken").value.trim() || agentCredentialToken;
    if (!token || !/^aionx_agent_[A-Za-z0-9_-]{43}$/u.test(token)) {
      throw new Error("Issue or paste a valid scoped AION agent credential first.");
    }
    agentCredentialToken = token;
    const response = await fetch(apiBaseUrl() + "/agent-runtime/payment-intents", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
        "Idempotency-Key": "agent-web-" + crypto.randomUUID(),
      },
      body: JSON.stringify({ amount: amountText, assetId: "native", recipient: destination }),
    });
    const created = await response.json() as NonNullable<typeof currentIntent> & { message?: string };
    if (!response.ok || !created.id) throw new Error(created.message ?? "Agent payment request was rejected by AION X.");
    renderIntent(created);
    intentStatus.textContent = "Agent-authenticated request evaluated by server-side PaymentPolicy · " + created.status;
  } catch (error) {
    intentStatus.textContent = error instanceof Error ? error.message : "Agent-originated intent creation failed.";
  } finally {
    createIntentButton.disabled = false;
  }
});

el<HTMLButtonElement>("connectApprover").addEventListener("click", async () => {
  const button = el<HTMLButtonElement>("connectApprover");
  button.disabled = true;
  approverStatus.textContent = "Authenticating separate approver…";
  try {
    const email = el<HTMLInputElement>("approverEmail").value.trim();
    const password = el<HTMLInputElement>("approverPassword").value;
    const totpCode = el<HTMLInputElement>("approverMfa").value.trim();
    if (!email || password.length < 12) throw new Error("Enter the distinct OWNER account credentials.");
    const loginResponse = await fetch(apiBaseUrl() + "/auth/login", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, ...(totpCode ? { totpCode } : {}) }),
    });
    const login = await loginResponse.json() as { accessToken?: string; message?: string };
    if (!loginResponse.ok || !login.accessToken) throw new Error(login.message ?? "Approver authentication failed.");
    const orgsResponse = await fetch(apiBaseUrl() + "/auth/organizations", {
      headers: { Authorization: "Bearer " + login.accessToken },
    });
    const orgs = await orgsResponse.json() as ApiOrganization[] | { message?: string };
    if (!orgsResponse.ok || !Array.isArray(orgs)) throw new Error(!Array.isArray(orgs) ? orgs.message ?? "Could not load approver organizations." : "Approver organization lookup failed.");
    const selected = selectedOrganizationId();
    const membership = orgs.find((org) => org.id === selected);
    if (!membership || membership.role !== "OWNER") throw new Error("The separate approver must be an OWNER in the selected organization.");
    approverToken = login.accessToken;
    approverStatus.textContent = "Distinct OWNER authenticated for the selected organization.";
    el<HTMLInputElement>("approverPassword").value = "";
    el<HTMLInputElement>("approverMfa").value = "";
    approveIntentButton.disabled = currentIntent?.status !== "PENDING_HUMAN_APPROVAL";
  } catch (error) {
    approverToken = null;
    approverStatus.textContent = error instanceof Error ? error.message : "Approver authentication failed.";
    approveIntentButton.disabled = true;
  } finally {
    button.disabled = false;
  }
});

approveIntentButton.addEventListener("click", async () => {
  if (!currentIntent || !approverToken) return;
  approveIntentButton.disabled = true;
  try {
    const updated = await apiJson<NonNullable<typeof currentIntent>>(
      "/organizations/current/payment-intents/" + encodeURIComponent(currentIntent.id) + "/decision",
      { method: "PATCH", body: JSON.stringify({ decision: "APPROVE" }) },
      approverToken,
    );
    renderIntent(updated);
    intentStatus.textContent = "Distinct OWNER approval recorded by the AION X API.";
  } catch (error) {
    intentStatus.textContent = error instanceof Error ? error.message : "Approval failed.";
    approveIntentButton.disabled = false;
  }
});

signGovernedButton.addEventListener("click", async () => {
  if (!wallet || !currentIntent || busy) return;
  busy = true;
  signGovernedButton.disabled = true;
  try {
    if (!["READY_FOR_OWNER_SIGNATURE", "OWNER_APPROVED"].includes(currentIntent.status)) {
      throw new Error("The intent is not yet cleared for wallet signature.");
    }
    if (currentIntent.assetId !== "native") throw new Error("This demo supports native XLM only.");
    if (currentIntent.recipient === wallet.address) throw new Error("Source and recipient wallets must differ.");
    const fee = await server.fetchBaseFee();
    if (!Number.isFinite(fee) || fee > MAX_FEE_STROOPS) throw new Error("Network fee exceeds the demo ceiling.");
    const sourceAccount = await server.loadAccount(wallet.address);
    const builder = new TransactionBuilder(sourceAccount, {
      fee: String(fee),
      networkPassphrase: NETWORK_PASSPHRASE,
    }).addOperation(Operation.payment({
      destination: currentIntent.recipient,
      asset: Asset.native(),
      amount: currentIntent.amount,
    }));
    if (currentIntent.memo) builder.addMemo(Memo.text(currentIntent.memo));
    const unsigned = builder.setTimeout(180).build();
    const signed = await signWalletTransaction(unsigned.toXDR(), wallet.address);
    if (!signed.signedTxXdr || (signed.signerAddress && signed.signerAddress !== wallet.address)) {
      throw new Error("Wallet signer identity did not match the connected wallet.");
    }
    const parsed = TransactionBuilder.fromXDR(signed.signedTxXdr, NETWORK_PASSPHRASE);
    if ("innerTransaction" in parsed) throw new Error("Fee-bump transactions are not supported.");
    const localHash = Array.from(parsed.hash()).map((byte) => byte.toString(16).padStart(2, "0")).join("");
    const reserved = await apiJson<NonNullable<typeof currentIntent>>(
      "/organizations/current/payment-intents/" + encodeURIComponent(currentIntent.id) + "/signature-reservation",
      { method: "POST", body: JSON.stringify({ signedTxXdr: signed.signedTxXdr }) },
    );
    if (reserved.transactionHash !== localHash || reserved.status !== "SIGNED") {
      throw new Error("The API did not confirm reservation of the exact locally signed transaction. Broadcast was stopped.");
    }
    renderIntent(reserved);
    intentStatus.textContent = "Exact signed transaction hash reserved and audited before broadcast.";
    await server.submitTransaction(parsed as Parameters<typeof server.submitTransaction>[0]);
    intentStatus.textContent = "Wallet broadcast submitted. Waiting for independent AION X Horizon reconciliation…";
    let reconciled: NonNullable<typeof currentIntent> | null = null;
    let lastError: unknown;
    for (let attempt = 0; attempt < 8; attempt += 1) {
      try {
        reconciled = await apiJson<NonNullable<typeof currentIntent>>(
          "/organizations/current/payment-intents/" + encodeURIComponent(currentIntent.id) + "/reconcile",
          { method: "POST" },
        );
        if (["CONFIRMED", "FAILED", "EXPIRED"].includes(reconciled.status)) break;
      } catch (error) {
        lastError = error;
      }
      await new Promise((resolve) => setTimeout(resolve, 1200));
    }
    if (!reconciled) throw lastError instanceof Error ? lastError : new Error("AION X reconciliation is still pending. Refresh the intent before retrying; do not broadcast again.");
    renderIntent(reconciled);
    if (reconciled.status !== "CONFIRMED") throw new Error("Horizon reconciliation did not confirm this payment. Server status: " + reconciled.status);
    resultBox.classList.remove("hidden", "error");
    resultBox.classList.add("success");
    resultBox.replaceChildren();
    const confirmed = document.createElement("div");
    confirmed.className = "success-head";
    confirmed.textContent = "✓ AION X PAYMENT RECONCILED · CONFIRMED";
    resultBox.append(confirmed);
    for (const [label, value] of [
      ["Amount", reconciled.amount + " XLM"],
      ["Recipient", reconciled.recipient],
      ["Transaction hash", reconciled.transactionHash ?? localHash],
    ]) {
      const row = document.createElement("div");
      row.className = "result-row";
      const name = document.createElement("span");
      name.textContent = label;
      const content = document.createElement("b");
      content.textContent = value;
      row.append(name, content);
      resultBox.append(row);
    }
    intentStatus.textContent = "AION X independently reconciled the payment as CONFIRMED.";
  } catch (error) {
    intentStatus.textContent = error instanceof Error ? error.message : "Governed payment flow stopped.";
  } finally {
    busy = false;
    signGovernedButton.disabled = !wallet || !currentIntent ||
      !["READY_FOR_OWNER_SIGNATURE", "OWNER_APPROVED"].includes(currentIntent.status);
  }
});

refreshIntentButton.addEventListener("click", async () => {
  refreshIntentButton.disabled = true;
  try { await refreshCurrentIntent(); }
  catch (error) { intentStatus.textContent = error instanceof Error ? error.message : "Could not refresh intent."; }
  finally { refreshIntentButton.disabled = !currentIntent; }
});


