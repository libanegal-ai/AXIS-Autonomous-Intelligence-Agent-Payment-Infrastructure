import { Asset, Horizon, Networks, Operation, StrKey, TransactionBuilder } from "@stellar/stellar-sdk";
import { isConnected, requestAccess, signTransaction } from "@stellar/varial-sdk";
import "./style.css";

const HORIZON_URL = "https://horizon-testnet.stellar.org";
const NETWORK_PASSPHRASE = Networks.TESTNET;
const MAX_DEMO_AMOUNT = 1;
const MAX_FEE_STROOPS = 10_000;
const DEFAULT_API_BASE_URL = import.meta.env.DEV
  ? "http://localhost:3000/v1"
  : "https://aion-x-api-knbr.onrender.com/v1";

type WalletState = { address: string } | null;
type VerifiedPayment = { hash: string; ledger: number; amount: string; destination: string; source: string; apiReconciled?: boolean; apiReconciliationError?: string };
type ApiOrganization = { id: string; name: string; slug: string; role: string };
type ApiAuthorization = { id: string; status: string; expiresAt: string };
type ApiPolicy = {
  id: string;
  scopeKey: string;
  assetCode: string;
  enabled: boolean;
  perTransactionLimit: string | number;
  dailyLimit: string | number;
  monthlyLimit: string | number;
  approvalThreshold: string | number;
  allowedRecipients: string[];
  allowedNetworks: string[];
};

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("App root not found");

app.innerHTML = `
  <main class="shell">
    <header class="topbar">
      <a class="brand" href="#"><span class="brand-mark">A</span><span>AION <b>X</b><small>AGENT WALLET · REAL LIMITS</small></span></a>
      <div class="network"><i></i> STELLAR TESTNET</div>
    </header>
    <section class="hero">
      <div class="eyebrow">MEDIUM TRACK · AGENT WALLET WITH REAL LIMITS</div>
      <h1>Let agents propose.<br><span>Let policy decide.</span></h1>
      <p>AION X puts enforceable spending rules between AI agents and Stellar payments. The backend checks limits and approved recipients; your wallet keeps the keys and final say.</p>
      <div class="hero-tags"><span>POLICY-GOVERNED</span><span>HUMAN-APPROVED</span><span>TESTNET-VERIFIED</span></div>
    </section>
    <section class="workspace">
      <div class="panel request-panel">
        <div class="panel-head"><div><div class="eyebrow">PAYMENT INTENT</div><h2>Agent request</h2></div><span class="step">01</span></div>
        <div class="agent-card"><div class="agent-icon">✳</div><div><b>Procurement Agent</b><small>Agent ID · AION-DEMO-001</small></div><span class="live-dot">DEMO</span></div>
        <div class="backend-box">
          <div class="policy-title"><span>AION X POLICY API</span><span class="policy-state">OPTIONAL LIVE BACKEND</span></div>
          <label for="apiBase">API base URL</label>
          <input id="apiBase" value="${DEFAULT_API_BASE_URL}" spellcheck="false" />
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
    <section class="policy-overview" aria-labelledby="policyOverviewTitle">
      <div class="overview-heading"><div><div class="eyebrow">LIVE CONTROL SURFACE</div><h2 id="policyOverviewTitle">Agent spending policy</h2></div><span class="overview-badge">SERVER CONFIGURED</span></div>
      <div id="policySnapshot" class="snapshot-state" role="status" aria-live="polite">Connect the AION X API to load organization policy. Local demo limits are shown above and are not a substitute for backend authorization.</div>
    </section>
    <footer><span>© AXIS LEDGER LAB LTD · AION X</span><span>OPEN SOURCE · TESTNET DEMO · NOT FOR REAL FUNDS</span></footer>
  </main>
`;

const server = new Horizon.Server(HORIZON_URL);
let wallet: WalletState = null;
let apiToken: string | null = null;
let apiOrganizations: ApiOrganization[] = [];
type PendingApiIntent = { id: string; organizationId: string; agentId: string; amount: string; recipient: string; sourceAddress: string };
const PENDING_PAYMENT_STORAGE_KEY = "aion-x-pending-payment-v1";
let pendingApiIntent: PendingApiIntent | null = null;
let pendingApiTransactionHash: string | null = null;
try {
  const saved = sessionStorage.getItem(PENDING_PAYMENT_STORAGE_KEY);
  if (saved) {
    const parsed = JSON.parse(saved) as { intent?: PendingApiIntent; transactionHash?: string | null };
    const intent = parsed.intent;
    if (
      intent && typeof intent.id === "string" &&
      typeof intent.organizationId === "string" &&
      typeof intent.agentId === "string" &&
      typeof intent.amount === "string" &&
      typeof intent.recipient === "string" &&
      typeof intent.sourceAddress === "string" &&
      (parsed.transactionHash == null || /^[0-9a-f]{64}$/iu.test(parsed.transactionHash))
    ) {
      pendingApiIntent = intent;
      pendingApiTransactionHash = parsed.transactionHash ?? null;
    } else {
      sessionStorage.removeItem(PENDING_PAYMENT_STORAGE_KEY);
    }
  }
} catch {
  // Storage may be unavailable in private browsing; in-memory safeguards remain active.
}
function persistPendingPayment() {
  try {
    if (pendingApiIntent) {
      sessionStorage.setItem(PENDING_PAYMENT_STORAGE_KEY, JSON.stringify({
        intent: pendingApiIntent,
        transactionHash: pendingApiTransactionHash,
      }));
    } else {
      sessionStorage.removeItem(PENDING_PAYMENT_STORAGE_KEY);
    }
  } catch {
    // Never block a payment flow because browser session storage is unavailable.
  }
}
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
const policySnapshot = el<HTMLDivElement>("policySnapshot");
let policySnapshotRequest = 0;

function addMetric(container: HTMLElement, label: string, value: string) {
  const metric = document.createElement("div");
  metric.className = "policy-metric";
  const caption = document.createElement("span");
  caption.textContent = label;
  const amount = document.createElement("b");
  amount.textContent = value;
  metric.append(caption, amount);
  container.append(metric);
}

async function refreshPolicySnapshot() {
  const requestId = ++policySnapshotRequest;
  const organizationId = organizationSelect.value;
  if (!apiToken || !organizationId) {
    policySnapshot.className = "snapshot-state";
    policySnapshot.textContent = "Connect the AION X API to load organization policy. Local demo limits are shown above and are not a substitute for backend authorization.";
    return;
  }
  const organization = apiOrganizations.find((item) => item.id === organizationId);
  if (!organization || organization.role !== "ADMIN" && organization.role !== "OWNER") {
    policySnapshot.className = "snapshot-state";
    policySnapshot.textContent = "AION X organization ADMIN access is required to view configured spending policies.";
    return;
  }
  policySnapshot.className = "snapshot-state loading";
  policySnapshot.textContent = "Loading the selected organization’s configured limits and approved recipients…";
  try {
    const base = apiBaseUrl();
    const headers = { Authorization: "Bearer " + apiToken, "X-Organization-Id": organizationId };
    const [policiesResponse, controlResponse] = await Promise.all([
      fetch(base + "/organizations/current/payment-policies", { headers }),
      fetch(base + "/organizations/current/payment-control", { headers }),
    ]);
    const policiesPayload = await policiesResponse.json() as ApiPolicy[] | { message?: string };
    const controlPayload = await controlResponse.json() as { frozen?: boolean } | { message?: string };
    if (!policiesResponse.ok || !Array.isArray(policiesPayload)) {
      const message = "message" in policiesPayload ? policiesPayload.message : undefined;
      throw new Error(message ?? "Could not load spending policies for this organization.");
    }
    if (!controlResponse.ok || !("frozen" in controlPayload)) {
      const message = "message" in controlPayload ? controlPayload.message : undefined;
      throw new Error(message ?? "Could not load the emergency payment-control status.");
    }
    if (requestId !== policySnapshotRequest) return;
    const agentId = el<HTMLInputElement>("agentId").value.trim();
    const agentPolicy = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(agentId)
      ? policiesPayload.find((policy) => policy.assetCode === "XLM" && policy.scopeKey === "AGENT:" + agentId)
      : undefined;
    const policy = agentPolicy ?? policiesPayload.find((item) => item.assetCode === "XLM" && item.scopeKey === "ORG");
    policySnapshot.replaceChildren();
    if (!policy || !policy.enabled) {
      policySnapshot.className = "snapshot-state";
      policySnapshot.textContent = "No enabled XLM policy covers this agent or organization. Payment authorization will fail closed until an administrator configures one.";
      return;
    }
    policySnapshot.className = "snapshot-state";
    const record = document.createElement("article");
    record.className = "policy-record";
    const header = document.createElement("div");
    header.className = "policy-record-head";
    const scope = document.createElement("strong");
    scope.textContent = policy.scopeKey.startsWith("AGENT:") ? "AGENT-SCOPED · XLM" : "ORGANIZATION DEFAULT · XLM";
    const control = document.createElement("span");
    control.className = "freeze-state" + (controlPayload.frozen ? " frozen" : "");
    control.textContent = controlPayload.frozen ? "PAYMENTS FROZEN" : "PAYMENTS ACTIVE";
    header.append(scope, control);
    const metrics = document.createElement("div");
    metrics.className = "policy-metrics";
    addMetric(metrics, "Per transaction", policy.perTransactionLimit + " XLM");
    addMetric(metrics, "Daily ceiling", policy.dailyLimit + " XLM");
    addMetric(metrics, "Monthly ceiling", policy.monthlyLimit + " XLM");
    addMetric(metrics, "Human approval above", policy.approvalThreshold + " XLM");
    addMetric(metrics, "Approved recipients", String(policy.allowedRecipients.length));
    addMetric(metrics, "Allowed networks", policy.allowedNetworks.join(", "));
    const recipients = document.createElement("div");
    recipients.className = "policy-recipients";
    const recipientsTitle = document.createElement("h3");
    recipientsTitle.textContent = "Approved recipient addresses";
    const recipientList = document.createElement("div");
    recipientList.className = "recipient-list";
    for (const address of policy.allowedRecipients) {
      const chip = document.createElement("span");
      chip.className = "recipient-chip";
      chip.textContent = address;
      recipientList.append(chip);
    }
    recipients.append(recipientsTitle, recipientList);
    const footnote = document.createElement("p");
    footnote.className = "policy-footnote";
    footnote.textContent = "Values shown are read from the authenticated policy API. This view shows configured ceilings, not current-period spend.";
    record.append(header, metrics, recipients, footnote);
    policySnapshot.append(record);
  } catch (error) {
    if (requestId !== policySnapshotRequest) return;
    policySnapshot.className = "snapshot-state error";
    policySnapshot.textContent = error instanceof Error ? error.message : "Unable to load the live policy snapshot.";
  }
}

organizationSelect.addEventListener("change", () => void refreshPolicySnapshot());
el<HTMLInputElement>("agentId").addEventListener("change", () => void refreshPolicySnapshot());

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
  resultBox.innerHTML = `
    <div class="success-head">✓ PAYMENT VERIFIED ON TESTNET</div>
    <div class="result-row"><span>Amount</span><b>${payment.amount} XLM</b></div>
    <div class="result-row"><span>Ledger</span><b>${payment.ledger}</b></div>
    <div class="result-row"><span>Transaction hash</span><code>${payment.hash}</code></div>
    ${payment.apiReconciled ? "<div class=\"result-row\"><span>AION X backend</span><b>EXECUTED · independently reconciled</b></div>" : payment.apiReconciliationError ? "<div class=\"result-row\"><span>AION X backend</span><b>Ledger verified; API reconciliation pending</b></div>" : ""}\n    <a class="explorer" target="_blank" rel="noreferrer" href="https://stellar.expert/explorer/testnet/tx/${payment.hash}">Open verified transaction ↗</a>
  `;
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
    organizationSelect.replaceChildren(...organizations.map((org) => {
      const option = document.createElement("option");
      option.value = org.id;
      option.textContent = org.name + " · " + org.role;
      return option;
    }));
    organizationSelect.disabled = false;
    apiStatus.textContent = "Authenticated · " + organizations.length + " organization(s) available";
    apiStatus.classList.add("connected");
    el<HTMLInputElement>("apiPassword").value = "";
    el<HTMLInputElement>("apiMfa").value = "";
    void refreshPolicySnapshot();
  } catch (error) {
    apiToken = null;
    apiOrganizations = [];
    organizationSelect.disabled = true;
    organizationSelect.innerHTML = '<option value="">Connect API first</option>';
    apiStatus.textContent = error instanceof Error ? error.message : "API connection failed.";
    apiStatus.classList.remove("connected");
    void refreshPolicySnapshot();
  } finally {
    apiConnectButton.disabled = false;
  }
});

connectButton.addEventListener("click", async () => {
  connectButton.disabled = true;
  try {
    const connected = await isConnected();
    if (!connected.isConnected) throw new Error("Varial wallet not detected. Install the Stellar Varial wallet extension.");
    const access = await requestAccess();
    if (access.error) throw new Error(access.error.message);
    if (!access.address || !StrKey.isValidEd25519PublicKey(access.address)) throw new Error("Wallet returned an invalid public address.");
    const network = await server.loadAccount(access.address);
    void network;
    wallet = { address: access.address };
    walletLabel.textContent = `Connected · ${access.address.slice(0, 8)}…${access.address.slice(-6)} · Testnet`;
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
    if ((pendingApiIntent || pendingApiTransactionHash) && !apiToken) {
      throw new Error("Reconnect to the AION X API to resume the existing authorized payment. Local demo mode cannot bypass a pending server authorization.");
    }
    setStep(1, "active", apiToken ? "Requesting server-side policy authorization" : "Checking local demo policy constraints");
    if (apiToken) {
      const organizationId = organizationSelect.value;
      const agentId = el<HTMLInputElement>("agentId").value.trim();
      if (!organizationId || !apiOrganizations.some((org) => org.id === organizationId)) throw new Error("Select a valid organization.");
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(agentId)) throw new Error("Enter the UUID of an ACTIVE AION X agent.");
      const base = apiBaseUrl();
      let authorization: ApiAuthorization & { message?: string };
      if (pendingApiIntent) {
        if (
          pendingApiIntent.organizationId !== organizationId ||
          pendingApiIntent.agentId !== agentId ||
          pendingApiIntent.amount !== amount ||
          pendingApiIntent.recipient !== destination ||
          pendingApiIntent.sourceAddress !== wallet.address
        ) {
          throw new Error("A payment intent is already awaiting approval. Keep the same organization, agent, amount, recipient and wallet until it is approved or rejected.");
        }
        const statusResponse = await fetch(base + "/organizations/current/payment-authorizations/" + encodeURIComponent(pendingApiIntent.id), {
          headers: { Authorization: "Bearer " + apiToken, "X-Organization-Id": organizationId },
        });
        authorization = await statusResponse.json() as ApiAuthorization & { message?: string };
        if (!statusResponse.ok) throw new Error(authorization.message ?? "Could not reload the existing AION X authorization.");
        apiAuthorizationId = pendingApiIntent.id;
      } else {
        const idempotencyKey = "aion-demo-" + crypto.randomUUID();
        const policyResponse = await fetch(base + "/organizations/current/payment-authorizations", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + apiToken, "X-Organization-Id": organizationId },
          body: JSON.stringify({
            agentId, idempotencyKey,
            amount, assetCode: "XLM", network: "stellar-testnet", recipient: destination, sourceAddress: wallet.address,
          }),
        });
        authorization = await policyResponse.json() as ApiAuthorization & { message?: string };
        if (!policyResponse.ok) throw new Error(authorization.message ?? "AION X policy engine rejected the request.");
        apiAuthorizationId = authorization.id;
        pendingApiIntent = { id: authorization.id, organizationId, agentId, amount, recipient: destination, sourceAddress: wallet.address };
        persistPendingPayment();
      }
      if (authorization.status !== "AUTHORIZED" && !(authorization.status === "EXECUTED" && pendingApiTransactionHash)) {
        throw new Error("AION X authorization " + authorization.id + " is " + authorization.status + ". Obtain approval from a different authorized human, then click Run policy checks again. The same payment intent will be reused.");
      }
      setStep(1, "done", "AION X API authorized the existing payment intent and its source, recipient, amount and Testnet policy");
    } else {
      setStep(1, "done", "Local demo rules passed; no backend authorization was requested");
    }

    if (apiToken && apiAuthorizationId && pendingApiTransactionHash) {
      const recoveredRecord = await server.transactions().transaction(pendingApiTransactionHash).call();
      if (recoveredRecord.hash !== pendingApiTransactionHash || recoveredRecord.successful !== true || !recoveredRecord.ledger_attr) {
        throw new Error("The previously submitted transaction could not be re-verified on Stellar Testnet. Do not submit another payment.");
      }
      const reconciliationResponse = await fetch(apiBaseUrl() + "/organizations/current/payment-authorizations/" + encodeURIComponent(apiAuthorizationId) + "/verify-testnet", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + apiToken, "X-Organization-Id": organizationSelect.value },
        body: JSON.stringify({ transactionHash: pendingApiTransactionHash }),
      });
      const reconciliation = await reconciliationResponse.json() as { status?: string; message?: string };
      if (!reconciliationResponse.ok || reconciliation.status !== "EXECUTED") {
        throw new Error(reconciliation.message ?? "The payment is already on Testnet; backend reconciliation is still pending. Do not submit another payment.");
      }
      showSuccess({ hash: pendingApiTransactionHash, ledger: recoveredRecord.ledger_attr, amount, destination, source: wallet.address, apiReconciled: true });
      pendingApiIntent = null;
      pendingApiTransactionHash = null;
      persistPendingPayment();
      return;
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
    const signed = await signTransaction(unsignedXdr, { networkPassphrase: NETWORK_PASSPHRASE, address: wallet.address });
    if (signed.error) throw new Error(signed.error.message);
    if (!signed.signedTxXdr || signed.signerAddress !== wallet.address) throw new Error("Wallet signature identity mismatch.");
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
    if (apiToken && apiAuthorizationId) {
      pendingApiTransactionHash = record.hash;
      persistPendingPayment();
    }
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
    if (apiReconciled || !apiToken) {
      pendingApiIntent = null;
      pendingApiTransactionHash = null;
      persistPendingPayment();
    }
  } catch (error) {
    setStep(currentStep, "error", error instanceof Error ? error.message : "Execution stopped");
    showError(error instanceof Error ? error.message : "Payment flow failed. No success is claimed.");
  } finally {
    busy = false;
    executeButton.disabled = !wallet;
  }
});
