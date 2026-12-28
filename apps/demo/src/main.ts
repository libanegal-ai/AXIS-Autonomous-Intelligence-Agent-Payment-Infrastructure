import { Asset, Horizon, Memo, Networks, Operation, StrKey, TransactionBuilder } from "@stellar/stellar-sdk";
import { isConnected, requestAccess, signMessage as varialSignMessage, signTransaction } from "@stellar/varial-sdk";
import "./style.css";
import { bindModuleDashboard, moduleDashboardMarkup } from "./module-dashboard";

const HORIZON_URL = "https://horizon-testnet.stellar.org";
const NETWORK_PASSPHRASE = Networks.TESTNET;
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
type ApiPaymentIntent = { id: string; status: string; amount: string; assetCode: string; destination: string; memo?: string | null; expiresAt: string; requestedByUserId: string; approvals?: Array<{ approverUserId: string; decision: string }>; execution?: { transactionHash?: string; status?: string } | null };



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
    ${moduleDashboardMarkup}
    <section class="workspace">
      <div class="panel request-panel">
        <div class="panel-head"><div><div class="eyebrow">PAYMENT INTENT</div><h2>Agent request</h2></div><span class="step">01</span></div>
        <div class="agent-card"><div class="agent-icon">✳</div><div><b>Governed agent payment request</b><small>Agent credential · distinct human approval · wallet-owner signing</small></div><span class="live-dot">DEMO</span></div>
        <div class="backend-box">
          <div class="policy-title"><span>AION X ACCOUNT & WALLET LINK</span><span class="policy-state">WALLET IDENTITY API</span></div>
          <label for="apiBase">API base URL</label>
          <input id="apiBase" value="${(runtimeEnv.VITE_API_BASE_URL?.trim() || "https://aion-x-api.onrender.com/v1").replace(/&/gu, "&amp;").replace(/"/gu, "&quot;")}" spellcheck="false" />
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
        <div class="amount-wrap"><input id="amount" inputmode="decimal" value="10" /><b>XLM</b></div>
        <div class="policy-box">
          <div class="policy-title"><span>SERVER PAYMENT POLICY</span><span class="policy-state">AION X API</span></div>
          <label for="maxPerTransaction">Maximum per transaction · XLM</label>
          <input id="maxPerTransaction" inputmode="decimal" value="10" />
          <label for="maxDailyTotal">Maximum daily total · XLM</label>
          <input id="maxDailyTotal" inputmode="decimal" value="10" />
          <label for="approvalCount">Required distinct human approvals</label>
          <input id="approvalCount" inputmode="numeric" value="2" />
          <button id="savePolicy" class="btn secondary" disabled>Save organization policy (Admin)</button>
          <div id="policyStatus" class="wallet-state">Authenticate an organization administrator to configure policy.</div>
        </div>
        <section class="agent-management">
          <div class="policy-title"><span>GOVERNED AGENT MANAGEMENT</span><span class="policy-state">ADMIN CONTROL</span></div>
          <label for="newAgentName">New agent name</label>
          <input id="newAgentName" maxlength="80" placeholder="e.g. Treasury Operations Agent" />
          <label for="newAgentDescription">Description <span>optional</span></label>
          <input id="newAgentDescription" maxlength="500" placeholder="Purpose and permitted workflow" />
          <button id="createAgent" class="btn secondary" disabled>Create paused agent</button>
          <div id="agentStatus" class="wallet-state">Authenticate an OWNER or ADMIN to manage agents.</div>
          <div id="agentsList" class="agent-list">No agents loaded.</div>
          <div class="agent-runtime">
            <div class="policy-title"><span>AGENT RUNTIME REQUEST</span><span class="policy-state">NO SIGNING AUTHORITY</span></div>
            <p class="fineprint">The selected agent credential can create a payment intent only. A separate human must approve; the wallet owner must sign and submit.</p>
            <button id="agentRequest" class="btn primary" disabled>Submit current payment as agent <span>↗</span></button>
            <div id="agentRuntimeStatus" class="wallet-state">Create an active agent and issue a credential first.</div>
          </div>
        </section>
        <button id="refreshIntents" class="btn secondary" disabled>Refresh payment requests</button>
        <div id="paymentIntents" class="wallet-state">Payment requests will appear here after API authentication.</div>
        <button id="connect" class="btn secondary">Connect Varial wallet</button>
        <div id="wallet" class="wallet-state">Wallet not connected</div>
        <button id="linkWallet" class="btn secondary" disabled>Verify & link wallet to account</button>
        <div id="linkStatus" class="wallet-state">Authenticate the AION X API and connect a wallet to link them.</div>
        <button id="execute" class="btn primary" disabled>Create governed payment request <span>↗</span></button>
        <p class="fineprint">AION X API enforces organization policy and distinct human approvals. Wallet signing remains a separate explicit action. Stellar Testnet only; never use real funds.</p>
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

bindModuleDashboard();

const server = new Horizon.Server(HORIZON_URL);
let wallet: WalletState = null;
let apiToken: string | null = null;
let apiOrganizations: ApiOrganization[] = [];
let walletLinked = false;
let currentUserId: string | null = null;
let busy = false;
let selectedRuntimeAgentId: string | null = null;
let runtimeAgentToken: string | null = null;

const el = <T extends HTMLElement>(id: string) => {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing element: ${id}`);
  return node as T;
};

// Build-time public API origin; local development remains convenient by default.
const configuredApiBase = runtimeEnv.VITE_API_BASE_URL?.trim();
el<HTMLInputElement>("apiBase").value = configuredApiBase || "http://localhost:3000/v1";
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
const policyStatus = el<HTMLDivElement>("policyStatus");
const paymentIntentsBox = el<HTMLDivElement>("paymentIntents");
const savePolicyButton = el<HTMLButtonElement>("savePolicy");
const refreshIntentsButton = el<HTMLButtonElement>("refreshIntents");
const createAgentButton = el<HTMLButtonElement>("createAgent");
const agentsListBox = el<HTMLDivElement>("agentsList");
const agentStatusBox = el<HTMLDivElement>("agentStatus");
const agentRequestButton = el<HTMLButtonElement>("agentRequest");
const agentRuntimeStatus = el<HTMLDivElement>("agentRuntimeStatus");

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
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Enter a positive XLM amount. The organization policy will enforce the maximum.");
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
    walletLinked = false;
    currentUserId = null;
    const meResponse = await fetch(base + "/auth/me", { headers: { Authorization: "Bearer " + login.accessToken } });
    if (meResponse.ok) currentUserId = ((await meResponse.json()) as { id?: string }).id ?? null;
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
    savePolicyButton.disabled = !organizations.some((org) => org.id === organizationSelect.value && ["OWNER", "ADMIN"].includes(org.role));
    refreshIntentsButton.disabled = false;
    executeButton.disabled = true;
    linkStatus.textContent = wallet ? "Ready to verify wallet ownership." : "Now connect your wallet to continue.";
    await loadPolicy();
    await refreshIntents();
    await loadAgents();
    el<HTMLInputElement>("apiPassword").value = "";
    el<HTMLInputElement>("apiMfa").value = "";
  } catch (error) {
    apiToken = null;
    apiOrganizations = [];
    walletLinked = false;
    currentUserId = null;
    savePolicyButton.disabled = true;
    refreshIntentsButton.disabled = true;
    executeButton.disabled = true;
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
    walletLinked = true;
    linkStatus.textContent = "Verified and linked to the selected AION X account · " + wallet.address.slice(0, 8) + "…" + wallet.address.slice(-6);
    linkStatus.classList.add("connected");
    executeButton.disabled = false;
  } catch (error) {
    linkStatus.textContent = error instanceof Error ? error.message : "Wallet linking failed.";
    walletLinked = false;
    executeButton.disabled = true;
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
    wallet = { address };
    linkWalletButton.disabled = !apiToken;
    linkStatus.textContent = apiToken ? "Ready to verify wallet ownership." : "Authenticate the AION X API to link this wallet to your account.";
    walletLabel.textContent = `Connected · ${address.slice(0, 8)}…${address.slice(-6)} · Testnet · ${walletProvider === "wallet-kit" ? "Stellar Wallets Kit" : "Varial"}`;
    walletLabel.classList.add("connected");
    executeButton.disabled = !apiToken || !walletLinked;
    setStep(0, "done", "Wallet address connected. Funding is not required for identity verification.");
  } catch (error) {
    showError(error instanceof Error ? error.message : "Wallet connection failed.");
  } finally {
    connectButton.disabled = false;
  }
});


async function apiCall(path: string, method = "GET", body?: unknown): Promise<any> {
  if (!apiToken) throw new Error("Authenticate with the AION X API first.");
  const organizationId = organizationSelect.value;
  if (!organizationId) throw new Error("Select an organization first.");
  const response = await fetch(apiBaseUrl() + path, {
    method,
    headers: {
      Authorization: "Bearer " + apiToken,
      "X-Organization-Id": organizationId,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const data = await response.json().catch(() => ({})) as Record<string, any>;
  if (!response.ok) throw new Error(typeof data.message === "string" ? data.message : "AION X API request failed (" + response.status + ").");
  return data;
}

async function loadAgents(): Promise<void> {
  if (!apiToken) return;
  agentsListBox.textContent = "Loading agents…";
  try {
    const agents = await apiCall("/agents");
    if (!Array.isArray(agents)) throw new Error("Unexpected agent list response.");
    const canAdmin = apiOrganizations.some((org) => org.id === organizationSelect.value && ["OWNER", "ADMIN"].includes(org.role));
    createAgentButton.disabled = !canAdmin;
    agentsListBox.replaceChildren();
    if (agents.length === 0) {
      agentsListBox.textContent = "No agents yet. Create one; new agents start PAUSED.";
      return;
    }
    for (const agent of agents) {
      const card = document.createElement("article");
      card.className = "managed-agent";
      const heading = document.createElement("div");
      heading.className = "managed-agent-head";
      const title = document.createElement("b");
      title.textContent = agent.name;
      const status = document.createElement("span");
      status.className = "agent-status " + String(agent.status).toLowerCase();
      status.textContent = agent.status;
      heading.append(title, status);
      const detail = document.createElement("small");
      detail.textContent = (agent.description || "No description") + " · " + agent._count?.credentials + " credential(s) · " + agent._count?.paymentIntents + " payment request(s)";
      card.append(heading, detail);
      // Credential issuance is intentionally gated by an explicit organisation-admin
      // grant. Surface that prerequisite in the demo instead of letting issuance fail.
      const permissions = await apiCall("/agents/" + encodeURIComponent(agent.id) + "/permissions");
      const hasPaymentPermission = Array.isArray(permissions) && permissions.some((permission: any) =>
        permission.resource === "payments" && permission.action === "intents:create");
      const permissionInfo = document.createElement("small");
      permissionInfo.textContent = hasPaymentPermission
        ? "Permission granted · payments:intents:create"
        : "Permission required · payments:intents:create";
      permissionInfo.className = hasPaymentPermission ? "permission-granted" : "permission-required";
      card.append(permissionInfo);
      const actions = document.createElement("div");
      actions.className = "credentials-grid";
      const action = (label: string, run: () => Promise<void>, enabled: boolean) => {
        const button = document.createElement("button");
        button.className = "btn secondary";
        button.textContent = label;
        button.disabled = !enabled;
        button.addEventListener("click", async () => {
          button.disabled = true;
          try { await run(); if (label !== "Manage credentials") await loadAgents(); }
          catch (error) { agentStatusBox.textContent = error instanceof Error ? error.message : "Agent action failed."; button.disabled = false; }
        });
        actions.append(button);
      };
      action("Activate", async () => { await apiCall("/agents/" + encodeURIComponent(agent.id) + "/status", "PATCH", { status: "ACTIVE" }); }, canAdmin && agent.status === "PAUSED");
      action("Pause", async () => { await apiCall("/agents/" + encodeURIComponent(agent.id) + "/status", "PATCH", { status: "PAUSED" }); if (selectedRuntimeAgentId === agent.id) { runtimeAgentToken = null; selectedRuntimeAgentId = null; agentRequestButton.disabled = true; } }, canAdmin && agent.status === "ACTIVE");
      action("Revoke agent", async () => { if (!window.confirm("Permanently revoke this agent? This cannot be undone.")) return; await apiCall("/agents/" + encodeURIComponent(agent.id) + "/status", "PATCH", { status: "REVOKED" }); if (selectedRuntimeAgentId === agent.id) { runtimeAgentToken = null; selectedRuntimeAgentId = null; agentRequestButton.disabled = true; } }, canAdmin && agent.status !== "REVOKED");
      action("Grant payment-intent permission", async () => {
        await apiCall("/agents/" + encodeURIComponent(agent.id) + "/permissions", "POST", { resource: "payments", action: "intents:create" });
        agentStatusBox.textContent = "payments:intents:create granted. You can now issue a scoped runtime credential.";
      }, canAdmin && agent.status !== "REVOKED" && !hasPaymentPermission);
      action("Revoke payment-intent permission", async () => {
        await apiCall("/agents/" + encodeURIComponent(agent.id) + "/permissions/revoke", "POST", { resource: "payments", action: "intents:create" });
        if (selectedRuntimeAgentId === agent.id) { runtimeAgentToken = null; selectedRuntimeAgentId = null; agentRequestButton.disabled = true; }
        agentStatusBox.textContent = "payments:intents:create revoked. Existing runtime credentials are no longer authorised.";
      }, canAdmin && agent.status !== "REVOKED" && hasPaymentPermission);
      action("Issue runtime credential", async () => {
        const issued = await apiCall("/agents/" + encodeURIComponent(agent.id) + "/credentials", "POST", { label: "AION X browser demo", expiresInDays: 1 });
        if (typeof issued.token !== "string" || typeof issued.credential?.id !== "string") throw new Error("Credential response is incomplete; the API did not return the one-time token and credential metadata.");
        runtimeAgentToken = issued.token;
        selectedRuntimeAgentId = agent.id;
        agentRequestButton.disabled = false;
        agentRuntimeStatus.textContent = "Credential " + issued.credential.id + " issued for " + agent.name + ". Token is held in memory for this page only; copy it now if you need an external runtime. It cannot be recovered.";
        const tokenBox = document.createElement("input");
        tokenBox.type = "text";
        tokenBox.readOnly = true;
        tokenBox.value = issued.token;
        tokenBox.setAttribute("aria-label", "New agent credential shown once");
        tokenBox.addEventListener("focus", () => tokenBox.select());
        agentRuntimeStatus.append(document.createElement("br"), tokenBox);
        agentStatusBox.textContent = "Credential created. The token is shown once and is never stored by AION X in plaintext.";
      }, canAdmin && agent.status === "ACTIVE" && hasPaymentPermission);
      action("Manage credentials", async () => {
        const credentials = await apiCall("/agents/" + encodeURIComponent(agent.id) + "/credentials");
        const detail = document.createElement("div");
        detail.className = "credential-list";
        if (!Array.isArray(credentials) || credentials.length === 0) {
          detail.textContent = "No credentials issued.";
        } else {
          for (const credential of credentials) {
            const row = document.createElement("div");
            row.className = "credential-row";
            const label = document.createElement("span");
            label.textContent = credential.label + " · " + credential.tokenPrefix + "… · expires " + new Date(credential.expiresAt).toLocaleString() + (credential.revokedAt ? " · REVOKED" : "");
            row.append(label);
            if (!credential.revokedAt && canAdmin) {
              const revoke = document.createElement("button");
              revoke.className = "btn secondary";
              revoke.textContent = "Revoke";
              revoke.addEventListener("click", async () => {
                revoke.disabled = true;
                try {
                  await apiCall("/agents/" + encodeURIComponent(agent.id) + "/credentials/" + encodeURIComponent(credential.id), "DELETE");
                  if (selectedRuntimeAgentId === agent.id) { runtimeAgentToken = null; selectedRuntimeAgentId = null; agentRequestButton.disabled = true; }
                  agentStatusBox.textContent = "Credential revoked.";
                  await loadAgents();
                } catch (error) { agentStatusBox.textContent = error instanceof Error ? error.message : "Credential revocation failed."; revoke.disabled = false; }
              });
              row.append(revoke);
            }
            detail.append(row);
          }
        }
        card.append(detail);
      }, canAdmin);
      card.append(actions);
      agentsListBox.append(card);
    }
  } catch (error) {
    agentsListBox.textContent = error instanceof Error ? error.message : "Could not load agents.";
  }
}

createAgentButton.addEventListener("click", async () => {
  createAgentButton.disabled = true;
  try {
    const name = el<HTMLInputElement>("newAgentName").value.trim();
    const description = el<HTMLInputElement>("newAgentDescription").value.trim();
    await apiCall("/agents", "POST", { name, ...(description ? { description } : {}) });
    el<HTMLInputElement>("newAgentName").value = "";
    el<HTMLInputElement>("newAgentDescription").value = "";
    agentStatusBox.textContent = "Agent created in PAUSED state. Activate it before issuing a runtime credential.";
    await loadAgents();
  } catch (error) {
    agentStatusBox.textContent = error instanceof Error ? error.message : "Agent creation failed.";
  } finally {
    createAgentButton.disabled = !apiToken || !apiOrganizations.some((org) => org.id === organizationSelect.value && ["OWNER", "ADMIN"].includes(org.role));
  }
});

agentRequestButton.addEventListener("click", async () => {
  if (!runtimeAgentToken || !selectedRuntimeAgentId || !apiToken) return;
  agentRequestButton.disabled = true;
  try {
    const destination = el<HTMLInputElement>("destination").value.trim();
    const amountText = el<HTMLInputElement>("amount").value.trim();
    if (!StrKey.isValidEd25519PublicKey(destination)) throw new Error("Recipient must be a valid Stellar public key.");
    if (!/^(?:0|[1-9][0-9]*)(?:\.[0-9]{1,7})?$/u.test(amountText) || !Number.isFinite(Number(amountText)) || Number(amountText) <= 0) {
      throw new Error("Enter a positive XLM amount with up to 7 decimal places.");
    }
    const amount = amountText;
    const response = await fetch(apiBaseUrl() + "/agent-runtime/agents/" + encodeURIComponent(selectedRuntimeAgentId) + "/payment-intents", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + runtimeAgentToken,
        "X-Organization-Id": organizationSelect.value,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ assetCode: "XLM", amount, destination, idempotencyKey: "aionx-agent-demo-" + crypto.randomUUID() }),
    });
    const data = await response.json().catch(() => ({})) as Record<string, any>;
    if (!response.ok) throw new Error(typeof data.message === "string" ? data.message : "Agent runtime request failed (" + response.status + ").");
    agentRuntimeStatus.textContent = "Agent-originated intent created · " + data.id + " · " + data.status + ". It is now visible in the human approval queue.";
    await refreshIntents();
  } catch (error) {
    agentRuntimeStatus.textContent = error instanceof Error ? error.message : "Agent runtime request failed.";
  } finally {
    agentRequestButton.disabled = !runtimeAgentToken || !selectedRuntimeAgentId;
  }
});

async function loadPolicy(): Promise<void> {
  if (!apiToken) return;
  try {
    const policies = await apiCall("/payments/policies");
    const policy = Array.isArray(policies) ? policies.find((item: any) => item.assetCode === "XLM" && item.network === "TESTNET") : null;
    if (policy) {
      el<HTMLInputElement>("maxPerTransaction").value = String(policy.maxPerTransaction);
      el<HTMLInputElement>("maxDailyTotal").value = String(policy.maxDailyTotal);
      el<HTMLInputElement>("approvalCount").value = String(policy.approvalCount);
      policyStatus.textContent = !policy.enabled ? "Policy is disabled. An administrator must enable it." : Number(policy.maxPerTransaction) < 10 || Number(policy.maxDailyTotal) < 10 ? "Existing policy loaded. To permit a 10 XLM payment, an OWNER or ADMIN must set both caps to at least 10 XLM and save the policy." : "Enabled XLM Testnet policy loaded. The saved per-transaction and daily caps permit a 10 XLM payment.";
    } else {
      policyStatus.textContent = "No XLM Testnet policy exists yet. Defaults are 10 XLM per transaction and 10 XLM daily; an OWNER or ADMIN must save the policy.";
    }
  } catch (error) {
    policyStatus.textContent = error instanceof Error ? error.message : "Could not load policy.";
  }
}

async function refreshIntents(): Promise<void> {
  const rows = await apiCall("/payments/intents");
  if (!Array.isArray(rows)) throw new Error("Unexpected payment intent response.");
  paymentIntentsBox.replaceChildren();
  if (rows.length === 0) {
    paymentIntentsBox.textContent = "No payment requests yet.";
    return;
  }
  for (const intent of rows as ApiPaymentIntent[]) {
    const card = document.createElement("section");
    card.className = "agent-card";
    card.style.display = "block";
    const title = document.createElement("b");
    title.textContent = intent.amount + " " + intent.assetCode + " · " + intent.status;
    const detail = document.createElement("small");
    detail.textContent = intent.destination.slice(0, 10) + "…" + intent.destination.slice(-6) + " · " + intent.id;
    card.append(title, detail);
    const actions = document.createElement("div");
    actions.className = "credentials-grid";
    const addAction = (label: string, action: () => Promise<void>, allowed: boolean) => {
      const button = document.createElement("button");
      button.className = "btn secondary";
      button.textContent = label;
      button.disabled = !allowed;
      button.addEventListener("click", async () => {
        button.disabled = true;
        try { await action(); await refreshIntents(); }
        catch (error) { showError(error instanceof Error ? error.message : "Payment action failed."); button.disabled = false; }
      });
      actions.append(button);
    };
    addAction("Approve", async () => { await apiCall("/payments/intents/" + encodeURIComponent(intent.id) + "/approvals", "POST", { decision: "APPROVE" }); }, intent.status === "PENDING_APPROVAL" && Boolean(currentUserId) && intent.requestedByUserId !== currentUserId && !intent.approvals?.some((approval) => approval.approverUserId === currentUserId));
    addAction("Reject", async () => { await apiCall("/payments/intents/" + encodeURIComponent(intent.id) + "/approvals", "POST", { decision: "REJECT" }); }, intent.status === "PENDING_APPROVAL" && intent.requestedByUserId !== currentUserId);
    addAction("Sign & submit with wallet", async () => { await signAndSubmitIntent(intent); }, intent.status === "APPROVED" && walletLinked && Boolean(wallet));
    addAction("Reconcile on Horizon", async () => { await apiCall("/payments/intents/" + encodeURIComponent(intent.id) + "/reconcile", "POST", {}); }, intent.status === "SUBMITTED");
    card.append(actions);
    paymentIntentsBox.append(card);
  }
}

function stellarAmount(value: string): string {
  const match = /^(0|[1-9][0-9]*)(?:\.([0-9]{1,7}))?$/u.exec(value);
  if (!match) throw new Error("XLM amounts must use no more than 7 decimal places.");
  return match[1] + "." + (match[2] ?? "").padEnd(7, "0");
}

async function signAndSubmitIntent(intent: ApiPaymentIntent): Promise<void> {
  if (!wallet || !walletLinked) throw new Error("Connect and verify the signing wallet first.");
  if (intent.status !== "APPROVED") throw new Error("Only an approved payment can be signed.");
  const destination = intent.destination;
  const amount = stellarAmount(intent.amount);
  if (!StrKey.isValidEd25519PublicKey(destination) || destination === wallet.address) throw new Error("Payment destination is invalid for this connected wallet.");
  setStep(1, "active", "AION X API approved this intent under organization policy.");
  const fee = await server.fetchBaseFee();
  if (!Number.isFinite(fee) || fee > MAX_FEE_STROOPS) throw new Error("Network fee exceeds the demo fee ceiling.");
  const sourceAccount = await server.loadAccount(wallet.address);
  const builder = new TransactionBuilder(sourceAccount, { fee: String(fee), networkPassphrase: NETWORK_PASSPHRASE })
    .addOperation(Operation.payment({ destination, asset: Asset.native(), amount }));
  if (intent.memo) builder.addMemo(Memo.text(intent.memo));
  const transaction = builder.setTimeout(180).build();
  setStep(2, "active", "Review the approved recipient and amount, then approve explicitly in your wallet.");
  const signed = await signWalletTransaction(transaction.toXDR(), wallet.address);
  if (!signed.signedTxXdr || (signed.signerAddress && signed.signerAddress !== wallet.address)) throw new Error("Wallet signature identity mismatch.");
  const signedTransaction = TransactionBuilder.fromXDR(signed.signedTxXdr, NETWORK_PASSPHRASE);
  if ("innerTransaction" in signedTransaction) throw new Error("Fee-bump envelopes are not permitted.");
  const signedView = signedTransaction as unknown as {
    source: string; fee: string; signatures: unknown[];
    operations: Array<{ type: string; destination?: string; amount?: string; asset?: { isNative?: () => boolean } }>;
  };
  const operation = signedView.operations[0];
  if (signedView.source !== wallet.address || signedView.operations.length !== 1 ||
      operation?.type !== "payment" || operation.destination !== destination ||
      operation.amount !== amount || operation.asset?.isNative?.() !== true ||
      signedView.signatures.length === 0 || Number(signedView.fee) > MAX_FEE_STROOPS ||
      Array.from(signedTransaction.hash()).join(",") !== Array.from(transaction.hash()).join(",")) {
    throw new Error("Signed XDR does not match the approved payment intent.");
  }
  // Persist the exact signed transaction hash before broadcasting. If the browser or
  // API loses the response after Horizon accepts it, the intent is already locked to
  // this hash and cannot be submitted as a different payment.
  const preparedHash = Array.from(signedTransaction.hash(), (byte) => byte.toString(16).padStart(2, "0")).join("");
  await apiCall("/payments/intents/" + encodeURIComponent(intent.id) + "/submission", "POST", {
    transactionHash: preparedHash, sourceAddress: wallet.address,
  });
  setStep(3, "active", "Signed transaction is durably recorded. Broadcasting this exact transaction to Stellar Testnet.");
  const submission = await server.submitTransaction(signedTransaction);
  if (submission.hash.toLowerCase() !== preparedHash) {
    throw new Error("Stellar returned a transaction hash different from the pre-recorded submission. Do not retry with a new transaction; reconcile the recorded hash.");
  }
  setStep(3, "active", "Transaction broadcast; AION X is independently reconciling the pre-recorded hash with Horizon.");
  const result = await apiCall("/payments/intents/" + encodeURIComponent(intent.id) + "/reconcile", "POST", {});
  if (result.status !== "CONFIRMED" || result.transactionHash !== preparedHash) {
    throw new Error("AION X has not independently confirmed this transaction yet. The intent remains locked to its recorded hash; refresh and retry reconciliation.");
  }
  setStep(3, "done", "AION X independently reconciled the payment against Stellar Testnet Horizon.");
  const verifiedRecord = await server.transactions().transaction(preparedHash).call();
  if (verifiedRecord.hash !== preparedHash || verifiedRecord.successful !== true || !verifiedRecord.ledger_attr) {
    throw new Error("AION X confirmed the payment, but the demo could not retrieve its final Testnet ledger receipt.");
  }
  showSuccess({ hash: result.transactionHash, ledger: verifiedRecord.ledger_attr, amount, destination, source: wallet.address });
}

savePolicyButton.addEventListener("click", async () => {
  savePolicyButton.disabled = true;
  try {
    const maxPerTransaction = el<HTMLInputElement>("maxPerTransaction").value.trim();
    const maxDailyTotal = el<HTMLInputElement>("maxDailyTotal").value.trim();
    const approvalCount = Number(el<HTMLInputElement>("approvalCount").value.trim());
    await apiCall("/payments/policies", "POST", { assetCode: "XLM", maxPerTransaction, maxDailyTotal, approvalCount, enabled: true });
    policyStatus.textContent = "Organization XLM Testnet policy saved.";
    await loadPolicy();
  } catch (error) { policyStatus.textContent = error instanceof Error ? error.message : "Policy save failed."; }
  finally { savePolicyButton.disabled = !apiToken || !apiOrganizations.some((org) => org.id === organizationSelect.value && ["OWNER", "ADMIN"].includes(org.role)); }
});

refreshIntentsButton.addEventListener("click", async () => {
  refreshIntentsButton.disabled = true;
  try { await refreshIntents(); }
  catch (error) { paymentIntentsBox.textContent = error instanceof Error ? error.message : "Could not load payment requests."; }
  finally { refreshIntentsButton.disabled = !apiToken; }
});

organizationSelect.addEventListener("change", async () => {
  walletLinked = false;
  executeButton.disabled = true;
  linkWalletButton.disabled = !apiToken || !wallet;
  savePolicyButton.disabled = !apiOrganizations.some((org) => org.id === organizationSelect.value && ["OWNER", "ADMIN"].includes(org.role));
  selectedRuntimeAgentId = null;
  runtimeAgentToken = null;
  agentRequestButton.disabled = true;
  await loadPolicy();
  await loadAgents();
  paymentIntentsBox.textContent = "Refresh payment requests to load this organization's queue.";
});

executeButton.addEventListener("click", async () => {
  if (busy || !wallet || !apiToken || !walletLinked) return;
  busy = true;
  executeButton.disabled = true;
  try {
    const destination = el<HTMLInputElement>("destination").value.trim();
    const amountText = el<HTMLInputElement>("amount").value.trim();
    const { amount } = validateIntent(destination, amountText);
    const idempotencyKey = "aionx-demo-" + crypto.randomUUID();
    const intent = await apiCall("/payments/intents", "POST", {
      assetCode: "XLM", amount, destination, idempotencyKey,
    }) as ApiPaymentIntent;
    setStep(1, "done", "Payment intent accepted by AION X organization policy; awaiting distinct human approvals.");
    paymentIntentsBox.textContent = "Payment request created: " + intent.id + " · " + intent.status + ". A different authorized member must approve it.";
    await refreshIntents();
  } catch (error) {
    showError(error instanceof Error ? error.message : "Payment request could not be created.");
  } finally {
    busy = false;
    executeButton.disabled = !wallet || !apiToken || !walletLinked;
  }
});
