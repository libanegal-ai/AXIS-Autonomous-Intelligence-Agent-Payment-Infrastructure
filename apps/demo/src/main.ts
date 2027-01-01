import { Asset, Horizon, Networks, Operation, StrKey, TransactionBuilder } from "@stellar/stellar-sdk";
import { isConnected, requestAccess, signMessage as varialSignMessage, signTransaction } from "@stellar/varial-sdk";
import "./style.css";

const HORIZON_URL = "https://horizon-testnet.stellar.org";
const NETWORK_PASSPHRASE = Networks.TESTNET;
const MAX_DEMO_AMOUNT = 1;
const MAX_FEE_STROOPS = 10_000;

type WalletState = { address: string } | null;
type VerifiedPayment = { hash: string; ledger: number; amount: string; destination: string; source: string; authorizationId?: string; apiReconciled?: boolean; apiReconciliationError?: string };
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
          <input id="apiBase" spellcheck="false" />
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
          <label for="agentCredential">Agent runtime credential <span>optional; intent creation only</span></label>
          <input id="agentCredential" type="password" autocomplete="off" spellcheck="false" placeholder="aionx_ag_..." />
          <div id="apiStatus" class="wallet-state">Not connected — local demo rules only</div>
        </div>
        <label for="destination">Recipient Stellar address</label>
        <input id="destination" autocomplete="off" spellcheck="false" placeholder="G... destination public key" />
        <label for="amount">Amount <span>Native XLM · Testnet only</span></label>
        <div class="amount-wrap"><input id="amount" inputmode="decimal" value="0.5" /><b>XLM</b></div>
        <div class="policy-box">
          <div class="policy-title"><span>LOCAL DEMO SAFETY LIMITS</span><span class="policy-state">NOT SERVER POLICY</span></div>
          <div class="rule"><i></i><span>Testnet network enforced</span><b>ON</b></div>
          <div class="rule"><i></i><span>Maximum payment ≤ 1 XLM</span><b>ON</b></div>
          <div class="rule"><i></i><span>Maximum fee ≤ 10,000 stroops</span><b>ON</b></div>
          <div class="rule"><i></i><span>Human wallet signature required</span><b>ON</b></div>
        </div>
        <button id="connect" class="btn secondary">Connect Varial wallet</button>
        <div id="wallet" class="wallet-state">Wallet not connected</div>
        <button id="linkWallet" class="btn secondary" disabled>Verify & link wallet to account</button>
        <div id="linkStatus" class="wallet-state">Authenticate the API and connect a wallet to link them.</div>
        <button id="execute" class="btn primary" disabled>Run policy checks <span>↗</span></button>
        <button id="approveIntent" class="btn secondary" disabled>Approve pending intent as this account</button>
        <div id="approvalStatus" class="wallet-state">A different authorized human must approve intents that require approval.</div>
        <p class="fineprint">Local demo caps run in this browser and are not authoritative. API mode requires server authorization and any required human approval. Testnet only; never use real funds.</p>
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
        <div class="trust-note"><span>◈</span><p><b>Keys never enter AION X.</b><br>The connected wallet signs locally. The browser submits the signed envelope directly to Testnet; the API receives the transaction hash for independent reconciliation.</p></div>
      </div>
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
let canApprovePendingIntent = false;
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
el<HTMLInputElement>("apiBase").value =
  import.meta.env.VITE_AION_X_API_BASE_URL || "http://localhost:3000/v1";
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
const approveIntentButton = el<HTMLButtonElement>("approveIntent");
const approvalStatus = el<HTMLDivElement>("approvalStatus");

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

  const addRow = (label: string, value: string, tag: "b" | "code" = "b") => {
    const row = document.createElement("div");
    row.className = "result-row";
    const name = document.createElement("span");
    name.textContent = label;
    const detail = document.createElement(tag);
    detail.textContent = value;
    row.append(name, detail);
    resultBox.append(row);
  };

  const heading = document.createElement("div");
  heading.className = "success-head";
  heading.textContent = "✓ PAYMENT VERIFIED ON TESTNET";
  resultBox.append(heading);
  addRow("Amount", `${payment.amount} XLM`);
  addRow("Ledger", String(payment.ledger));
  addRow("Transaction hash", payment.hash, "code");
  if (payment.authorizationId) {
    addRow("AION X authorization", payment.authorizationId, "code");
    addRow(
      "AION X backend",
      payment.apiReconciled
        ? "EXECUTED · independently reconciled"
        : payment.apiReconciliationError
          ? "Ledger verified; API reconciliation pending"
          : "Reconciliation not confirmed",
    );
  } else {
    addRow("Authorization mode", "LOCAL DEMO RULES ONLY · no server authorization");
  }

  const explorerLink = document.createElement("a");
  explorerLink.className = "explorer";
  explorerLink.target = "_blank";
  explorerLink.rel = "noreferrer";
  explorerLink.href = `https://stellar.expert/explorer/testnet/tx/${encodeURIComponent(payment.hash)}`;
  explorerLink.textContent = "Open verified transaction ↗";
  resultBox.append(explorerLink);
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

function canCurrentAccountApprove(organizationId: string): boolean {
  return apiOrganizations.some((organization) =>
    organization.id === organizationId && (organization.role === "OWNER" || organization.role === "ADMIN"));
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
    organizationSelect.innerHTML = organizations.map((org) => `<option value="${org.id}">${org.name} · ${org.role}</option>`).join("");
    organizationSelect.disabled = false;
    apiStatus.textContent = "Authenticated · " + organizations.length + " organization(s) available";
    apiStatus.classList.add("connected");
    linkWalletButton.disabled = !wallet;
    el<HTMLInputElement>("apiPassword").value = "";
    el<HTMLInputElement>("apiMfa").value = "";
  } catch (error) {
    apiToken = null;
    apiOrganizations = [];
    organizationSelect.disabled = true;
    organizationSelect.innerHTML = '<option value="">Connect API first</option>';
    apiStatus.textContent = error instanceof Error ? error.message : "API connection failed.";
    apiStatus.classList.remove("connected");
    linkWalletButton.disabled = true;
    linkStatus.textContent = "Authenticate the API and connect a wallet to link them.";
    linkStatus.classList.remove("connected");
  } finally {
    apiConnectButton.disabled = false;
  }
});


function signatureToBase64(signature: string | Uint8Array | null | undefined): string | undefined {
  if (!signature) return undefined;
  if (typeof signature === "string") return signature;
  let binary = "";
  for (const byte of signature) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function signWalletLinkMessage(message: string, address: string): Promise<{ signature?: string; signerAddress?: string }> {
  const result = await varialSignMessage(message, { address });
  if (result.error) throw new Error(result.error.message);
  return {
    signature: signatureToBase64(result.signedMessage),
    signerAddress: result.signerAddress,
  };
}

organizationSelect.addEventListener("change", () => {
  linkStatus.textContent = "Wallet link must be verified for the selected organization.";
  linkStatus.classList.remove("connected");
  linkWalletButton.disabled = !apiToken || !wallet;
  approveIntentButton.disabled = !canApprovePendingIntent ||
    !pendingApiIntent || pendingApiIntent.organizationId !== organizationSelect.value ||
    !canCurrentAccountApprove(organizationSelect.value);
});

approveIntentButton.addEventListener("click", async () => {
  const intent = pendingApiIntent;
  if (busy || !apiToken || !intent || !canApprovePendingIntent) return;
  if (intent.organizationId !== organizationSelect.value) {
    approvalStatus.textContent = "Select the organization that owns this pending payment intent.";
    return;
  }
  if (!canCurrentAccountApprove(intent.organizationId)) {
    approvalStatus.textContent = "Approval requires an OWNER or ADMIN account in this organization.";
    return;
  }
  const confirmed = window.confirm(
    `Approve ${intent.amount} XLM to ${intent.recipient} from ${intent.sourceAddress}? ` +
    "The API will reject this if the current user requested or issued the agent credential for this payment.",
  );
  if (!confirmed) return;

  busy = true;
  approveIntentButton.disabled = true;
  executeButton.disabled = true;
  approvalStatus.textContent = "Submitting explicit human approval to the AION X API…";
  approvalStatus.classList.remove("connected");
  try {
    const response = await fetch(
      apiBaseUrl() + "/organizations/current/payment-authorizations/" + encodeURIComponent(intent.id) + "/decision",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + apiToken,
          "X-Organization-Id": intent.organizationId,
        },
        body: JSON.stringify({ decision: "APPROVE", reason: "Explicit approval in the AION X Testnet demo." }),
      },
    );
    const result = await response.json() as { status?: string; message?: string };
    if (!response.ok || result.status !== "AUTHORIZED") {
      throw new Error(result.message ?? "AION X did not authorize this approval.");
    }
    canApprovePendingIntent = false;
    approvalStatus.textContent = "Approved by this organization account. Select Run policy checks to continue to wallet signing.";
    approvalStatus.classList.add("connected");
  } catch (error) {
    canApprovePendingIntent = true;
    approvalStatus.textContent = error instanceof Error ? error.message : "Human approval failed.";
    approvalStatus.classList.remove("connected");
  } finally {
    busy = false;
    approveIntentButton.disabled = !canApprovePendingIntent;
    executeButton.disabled = !wallet;
  }
});

linkWalletButton.addEventListener("click", async () => {
  if (!apiToken || !wallet || linkWalletButton.disabled) return;
  linkWalletButton.disabled = true;
  linkStatus.textContent = "Requesting a one-time account-bound wallet challenge…";
  linkStatus.classList.remove("connected");
  try {
    const organizationId = organizationSelect.value;
    if (!organizationId || !apiOrganizations.some((org) => org.id === organizationId)) {
      throw new Error("Select an authenticated AION X organization first.");
    }
    const base = apiBaseUrl();
    const headers = {
      "Content-Type": "application/json",
      Authorization: "Bearer " + apiToken,
      "X-Organization-Id": organizationId,
    };
    const challengeResponse = await fetch(base + "/wallet-links/challenges", {
      method: "POST",
      headers,
      body: JSON.stringify({ publicAddress: wallet.address, network: "stellar-testnet", label: "AION X Testnet wallet" }),
    });
    const challenge = await challengeResponse.json() as { message?: string; expiresAt?: string; messageError?: string };
    if (!challengeResponse.ok || !challenge.message || !challenge.expiresAt) {
      throw new Error(challenge.messageError ?? "AION X could not create the wallet-link challenge.");
    }
    if (Date.parse(challenge.expiresAt) <= Date.now()) throw new Error("Wallet-link challenge expired before signing.");
    linkStatus.textContent = "Review and sign the wallet-link proof in Varial. This proves address control only; it does not move funds.";
    const signed = await signWalletLinkMessage(challenge.message, wallet.address);
    if (!signed.signature || (signed.signerAddress && signed.signerAddress !== wallet.address)) {
      throw new Error("Wallet message signature identity mismatch.");
    }
    const verifyResponse = await fetch(base + "/wallet-links/verify", {
      method: "POST",
      headers,
      body: JSON.stringify({ message: challenge.message, signature: signed.signature }),
    });
    const linked = await verifyResponse.json() as { status?: string; address?: string; publicAddress?: string; message?: string };
    const linkedAddress = linked.address ?? linked.publicAddress;
    if (!verifyResponse.ok || linked.status !== "VERIFIED" || linkedAddress !== wallet.address) {
      throw new Error(linked.message ?? "AION X did not verify the wallet link.");
    }
    linkStatus.textContent = "Verified and linked to the selected AION X organization · " + wallet.address.slice(0, 8) + "…" + wallet.address.slice(-6);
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
    linkWalletButton.disabled = !apiToken;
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
    const agentCredential = el<HTMLInputElement>("agentCredential").value.trim();
    if (agentCredential && !apiToken) {
      throw new Error("Authenticate a human AION X account before using an agent credential so the intent can be reviewed and approved.");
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
        const policyResponse = agentCredential
          ? await fetch(base + "/agent/payment-intents", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: "Bearer " + agentCredential,
                "X-Organization-Id": organizationId,
                "X-Agent-Id": agentId,
              },
              body: JSON.stringify({
                idempotencyKey, amount, assetCode: "XLM", network: "stellar-testnet",
                recipient: destination, sourceAddress: wallet.address,
              }),
            })
          : await fetch(base + "/organizations/current/payment-authorizations", {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: "Bearer " + apiToken, "X-Organization-Id": organizationId },
              body: JSON.stringify({
                agentId, idempotencyKey,
                amount, assetCode: "XLM", network: "stellar-testnet", recipient: destination, sourceAddress: wallet.address,
              }),
            });
        authorization = await policyResponse.json() as ApiAuthorization & { message?: string };
        if (!policyResponse.ok) throw new Error(authorization.message ?? "AION X policy engine rejected the request.");
        if (agentCredential) el<HTMLInputElement>("agentCredential").value = "";
        apiAuthorizationId = authorization.id;
        pendingApiIntent = { id: authorization.id, organizationId, agentId, amount, recipient: destination, sourceAddress: wallet.address };
        persistPendingPayment();
      }
      if (authorization.status !== "AUTHORIZED" && !(authorization.status === "EXECUTED" && pendingApiTransactionHash)) {
        canApprovePendingIntent = authorization.status === "PENDING_APPROVAL";
        approveIntentButton.disabled = !canApprovePendingIntent || !canCurrentAccountApprove(organizationId);
        approvalStatus.textContent = canApprovePendingIntent
          ? canCurrentAccountApprove(organizationId)
            ? "This intent awaits explicit approval. Review the payment details, then approve as a different authorized human."
            : "This intent awaits approval by a different OWNER or ADMIN. Sign in with an eligible account to approve it."
          : "This payment authorization is not ready for wallet signing.";
        approvalStatus.classList.remove("connected");
        throw new Error("AION X authorization " + authorization.id + " is " + authorization.status + ". Obtain approval from a different authorized human, then click Run policy checks again. The same payment intent will be reused.");
      }
      canApprovePendingIntent = false;
      approveIntentButton.disabled = true;
      if (authorization.status === "AUTHORIZED") {
        approvalStatus.textContent = "AION X authorized the payment. Wallet-owner signature is still required.";
        approvalStatus.classList.add("connected");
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
      showSuccess({
        hash: pendingApiTransactionHash,
        ledger: recoveredRecord.ledger_attr,
        amount,
        destination,
        source: wallet.address,
        authorizationId: apiAuthorizationId,
        apiReconciled: true,
      });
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
    showSuccess({
      hash: record.hash,
      ledger: record.ledger_attr,
      amount,
      destination,
      source: wallet.address,
      authorizationId: apiAuthorizationId ?? undefined,
      apiReconciled,
      apiReconciliationError,
    });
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
