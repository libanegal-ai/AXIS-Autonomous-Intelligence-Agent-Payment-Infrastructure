export type ModuleStatus = "IMPLEMENTED" | "PARTIAL" | "PLANNED";

type ProductModule = {
  id: string;
  name: string;
  subtitle: string;
  status: ModuleStatus;
  summary: string;
  available: string[];
  remaining: string[];
};

const modules: ProductModule[] = [
  {
    id: "wallet", name: "AION Wallet", subtitle: "Wallet identity & connectivity", status: "PARTIAL",
    summary: "Wallet connection adapters and account-bound SEP-53 ownership proof are present in the candidate code, but the public demo is not yet end-to-end operational: the deployed API branch and mobile WalletConnect configuration must be aligned and live-tested.",
    available: ["Desktop Varial extension adapter", "Mobile WalletConnect adapter (requires a project ID)", "Stellar Testnet wallet identity challenge and signature verification code"],
    remaining: ["Deploy and verify the wallet-link API against its dedicated database", "Configure the public demo API origin and exact CORS allowlist", "Configure WalletConnect project ID and test on iPhone", "End-to-end desktop and mobile wallet ownership-link tests", "Wallet portfolio and lifecycle console", "Production custody model decision and review"],
  },
  {
    id: "pay", name: "AION Pay", subtitle: "Governed payment orchestration", status: "IMPLEMENTED",
    summary: "The current payment flow supports policy-bound intents, distinct human approvals, explicit wallet-owner signing, Testnet submission and Horizon reconciliation.",
    available: ["XLM Testnet payment intents", "Organisation limits and approval rules", "Human approval and wallet-owner signing", "Transaction hash binding and Horizon verification"],
    remaining: ["Additional assets and networks after validation", "Production-grade payment operations and release controls"],
  },
  {
    id: "agents", name: "AION Agents", subtitle: "Agent identity & runtime", status: "PARTIAL",
    summary: "The API and browser demo support organisation-scoped agent lifecycle, explicit payment permission grants, least-privilege credentials and agent-originated payment intents. Agents cannot approve, sign or broadcast.",
    available: ["Create paused agents", "Activate, pause and revoke agents", "Explicitly grant/revoke payments:intents:create", "Issue, list and revoke scoped credentials", "Agent-originated payment-intent API and browser flow"],
    remaining: ["Agent orchestration and monitored runtime", "Production-grade agent observability and operational controls"],
  },
  {
    id: "connect", name: "AION Connect", subtitle: "Developer APIs & integrations", status: "PARTIAL",
    summary: "A versioned NestJS API and authenticated organisation-scoped endpoint directory are available. Developer portal UX, OpenAPI publication, SDKs, API-key self-service and webhook management remain unimplemented.",
    available: ["Versioned REST API", "API authentication and organisation scoping", "GET /v1/connect/catalog endpoint directory", "Documented access classes and security boundaries"],
    remaining: ["Developer portal and API key management UX", "Published OpenAPI contract and SDK packages", "Webhook registration, delivery and replay console"],
  },
  {
    id: "sentinel", name: "AION Sentinel", subtitle: "Policy, risk & security controls", status: "PARTIAL",
    summary: "Deterministic organisation payment limits, approval separation and agent credential restrictions exist. Read-only audit-event and hash-chain verification endpoints are now exposed. A standalone risk intelligence and monitoring product is not yet implemented.",
    available: ["Per-transaction and daily XLM limits", "Distinct-human approval checks", "Agent credential scope, expiry and revocation", "GET /v1/sentinel/audit/events", "GET /v1/sentinel/audit/verify"],
    remaining: ["Risk signal engine and configurable risk rules", "Anomaly monitoring and alert workflows", "Security operations dashboard"],
  },
  {
    id: "treasury", name: "AION Treasury", subtitle: "Ledger, balances & reconciliation", status: "PARTIAL",
    summary: "The database contains ledger entities and the payment flow supports Testnet reconciliation. Read-only account, posted-balance and journal endpoints are now exposed. A complete treasury dashboard and fully validated double-entry posting workflow are not yet evidenced.",
    available: ["Ledger account, journal and entry data model", "Payment reconciliation against Stellar Horizon", "GET /v1/treasury/summary", "GET /v1/treasury/accounts", "GET /v1/treasury/balances", "GET /v1/treasury/journals"],
    remaining: ["Balanced double-entry posting and reversal tests", "Available/reserved balance views", "Treasury reporting and exception management"],
  },
  {
    id: "commerce", name: "AION Commerce", subtitle: "Merchant & machine commerce", status: "PARTIAL",
    summary: "Organisation-scoped merchant onboarding and invoice lifecycle APIs are now available. Checkout, order management, payment settlement and machine-to-machine commerce remain unimplemented.",
    available: ["Draft merchant profile creation and activation/suspension controls", "Idempotent draft invoice creation with validated line-item totals", "Issue and void invoice lifecycle", "Organisation-scoped invoice listing", "Audit events for merchant and invoice changes"],
    remaining: ["Customer checkout and order management", "Payment-intent integration and settlement reconciliation", "Refund, dispute and tax workflows", "Machine-to-machine commerce and merchant-facing UI"],
  },
  {
    id: "intelligence", name: "AION Intelligence", subtitle: "Analytics & decision support", status: "PARTIAL",
    summary: "A read-only, organisation-scoped 30-day payment overview is now available through the API. Forecasting, simulation and a full intelligence dashboard are not yet implemented.",
    available: ["GET /v1/intelligence/payment-overview", "30-day payment-intent totals and status breakdown", "Configured payment-policy summary"],
    remaining: ["Event and metrics data contracts", "Financial analytics, forecasting and simulation", "Decision-support UI with explainable evidence"],
  },
];

const statusLabel: Record<ModuleStatus, string> = {
  IMPLEMENTED: "Existing implementation",
  PARTIAL: "Partially implemented",
  PLANNED: "Planned — not yet built",
};

const htmlEscapeMap: Record<string, string> = {
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
};
const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/gu, (char) => htmlEscapeMap[char] ?? char);

export const moduleDashboardMarkup = `
  <section class="module-directory" aria-labelledby="moduleDirectoryTitle">
    <div class="module-directory-head">
      <div>
        <div class="eyebrow">AION X PRODUCT DIRECTORY</div>
        <h2 id="moduleDirectoryTitle">Platform modules</h2>
        <p>Eight connected product surfaces. Select a module to inspect its current scope and implementation status.</p>
      </div>
      <span class="module-count">08 MODULES</span>
    </div>
    <div class="module-grid">
      ${modules.map((module) => `
        <button class="module-card ${module.status.toLowerCase()}" type="button" data-module-id="${module.id}" aria-pressed="false">
          <span class="module-card-top"><span class="module-index">${String(modules.indexOf(module) + 1).padStart(2, "0")}</span><span class="module-status">${statusLabel[module.status]}</span></span>
          <strong>${escapeHtml(module.name)}</strong>
          <span class="module-subtitle">${escapeHtml(module.subtitle)}</span>
          <span class="module-open">View module details ↗</span>
        </button>
      `).join("")}
    </div>
    <div class="module-detail" id="moduleDetail" aria-live="polite">
      <div class="module-detail-empty">Choose any module above to view what exists today and what remains to be built.</div>
    </div>
    <p class="module-disclaimer">Implementation labels describe repository evidence on this candidate branch. They do not imply production readiness, security certification or Mainnet support.</p>
  </section>
`;

export function bindModuleDashboard(): void {
  const grid = document.querySelector<HTMLElement>(".module-grid");
  const detail = document.querySelector<HTMLElement>("#moduleDetail");
  if (!grid || !detail) return;

  grid.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target.closest<HTMLButtonElement>("[data-module-id]") : null;
    if (!target) return;
    const module = modules.find((item) => item.id === target.dataset.moduleId);
    if (!module) return;

    grid.querySelectorAll<HTMLButtonElement>("[data-module-id]").forEach((button) => {
      const selected = button === target;
      button.classList.toggle("selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });

    const list = (items: string[]) => items.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
    detail.innerHTML = `
      <div class="module-detail-head">
        <div><span class="eyebrow">${statusLabel[module.status]}</span><h3>${escapeHtml(module.name)}</h3><p>${escapeHtml(module.summary)}</p></div>
        <span class="module-detail-status ${module.status.toLowerCase()}">${module.status}</span>
      </div>
      <div class="module-detail-columns">
        <div><h4>Available in this candidate</h4><ul>${list(module.available)}</ul></div>
        <div><h4>Remaining engineering work</h4><ul>${list(module.remaining)}</ul></div>
      </div>
    `;
  });
}
