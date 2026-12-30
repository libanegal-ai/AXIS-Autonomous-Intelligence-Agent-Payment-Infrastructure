type OrganizationRole = "OWNER" | "ADMIN" | "OPERATOR" | "VIEWER";

type Agent = {
  id: string; name: string; description: string | null; status: "ACTIVE" | "PAUSED" | "REVOKED";
  createdAt: string; updatedAt: string;
};
type Credential = {
  id: string; name: string; expiresAt: string; revokedAt: string | null;
  lastUsedAt: string | null; createdAt: string;
};
type PaymentIntent = {
  id: string; agentId: string; requestedByUserId: string | null; requestedByAgentId: string | null;
  approvedByUserId: string | null; amount: string; assetCode: string; network: string;
  recipient: string; sourceAddress: string | null; status: string; decision: string | null;
  decisionReason: string | null; expiresAt: string; createdAt: string; decidedAt: string | null;
  executedAt: string | null; stellarTransactionHash: string | null; stellarLedger: number | null;
  agent: { name: string };
};

type AuditEvent = { id: string; sequence: string; actorUserId: string | null; actorAgentId: string | null; action: string; resourceType: string; resourceId: string | null; occurredAt: string; eventHash: string };

type ConsoleContext = {
  getBase: () => string;
  getToken: () => string | null;
  getOrganizationId: () => string;
  getRole: () => string | undefined;
};

const escapeHtml = (value: unknown): string => String(value ?? "").replace(/[&<>"']/gu, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char] ?? char));

const dateLabel = (value: string | null): string => value
  ? new Date(value).toLocaleString()
  : "—";

export function initAdminConsole(context: ConsoleContext): void {
  const root = document.getElementById("consoleView");
  if (!root) return;
  root.innerHTML = `
    <section class="console-head">
      <div><div class="eyebrow">AION X GOVERNANCE</div><h2>Operations console</h2>
      <p>Manage agent access, inspect payment requests and keep human approval separate from agent execution.</p></div>
      <button id="consoleRefresh" class="btn secondary console-refresh">↻ Refresh data</button>
    </section>
    <div id="consoleMessage" class="console-message" role="status">Authenticate with the AION X API to load organization data.</div>
    <section class="console-grid">
      <article class="panel console-panel">
        <div class="panel-head"><div><div class="eyebrow">AGENT LIFECYCLE</div><h2>Agents</h2></div><span class="step">01</span></div>
        <form id="agentCreateForm" class="console-form">
          <label for="newAgentName">New agent name</label><input id="newAgentName" maxlength="120" required placeholder="e.g. Procurement Agent"/>
          <label for="newAgentDescription">Description</label><input id="newAgentDescription" maxlength="500" placeholder="Purpose and allowed workflow"/>
          <button class="btn primary" type="submit">Create paused agent</button>
        </form>
        <div id="agentsList" class="console-list"><div class="empty-state">Connect the API to load agents.</div></div>
      </article>
      <article class="panel console-panel">
        <div class="panel-head"><div><div class="eyebrow">MACHINE ACCESS</div><h2>Agent credentials</h2></div><span class="step">02</span></div>
        <p class="console-help">Credentials can create payment intents only. Raw tokens appear once and are never displayed again.</p>
        <div id="credentialAgentHint" class="empty-state">Select an active agent to manage credentials.</div>
        <form id="credentialForm" class="console-form" hidden>
          <label for="credentialName">Credential label</label><input id="credentialName" maxlength="80" required placeholder="Procurement runtime"/>
          <label for="credentialExpiry">Expires in</label><select id="credentialExpiry"><option value="1">1 day</option><option value="7">7 days</option><option value="30" selected>30 days</option><option value="60">60 days</option><option value="90">90 days</option></select>
          <button class="btn primary" type="submit">Issue credential</button>
        </form>
        <div id="credentialsList" class="console-list"><div class="empty-state">No agent selected.</div></div>
      </article>
    </section>
    <section id="intentPanel" class="panel console-panel intent-panel">
      <div class="panel-head"><div><div class="eyebrow">POLICY & APPROVAL</div><h2>Payment intents</h2></div><span class="step">03</span></div>
      <div class="intent-toolbar"><select id="intentStatus"><option value="">All statuses</option><option value="PENDING_APPROVAL">Pending approval</option><option value="AUTHORIZED">Authorized</option><option value="REJECTED">Rejected</option><option value="EXECUTED">Executed</option><option value="EXPIRED">Expired</option></select><button id="intentRefresh" class="btn secondary">Load intents</button></div>
      <div id="intentsList" class="console-list"><div class="empty-state">Connect the API to load payment intents.</div></div>
    </section>
    <section class="panel console-panel audit-panel">
      <div class="panel-head"><div><div class="eyebrow">APPEND-ONLY EVIDENCE</div><h2>Audit history</h2></div><span class="step">04</span></div>
      <div class="intent-toolbar"><button id="auditRefresh" class="btn secondary">Load audit events</button><button id="auditVerify" class="btn secondary">Verify audit chain</button></div>
      <div id="auditVerification" class="console-message">Audit verification has not been run in this session.</div>
      <div id="auditList" class="console-list"><div class="empty-state">Connect the API to load audit history.</div></div>
    </section>
    <div class="trust-note console-trust"><span>◈</span><p><b>Authority boundary:</b> agents can request payment intents only. Authorized humans approve or reject. The wallet owner signs locally. Stellar Horizon independently verifies the Testnet transaction.</p></div>
    <div id="credentialReveal" class="credential-reveal" hidden></div>
  `;

  const byId = <T extends HTMLElement>(id: string): T => {
    const node = document.getElementById(id);
    if (!node) throw new Error("Missing console element: " + id);
    return node as T;
  };
  const message = byId<HTMLDivElement>("consoleMessage");
  const agentsList = byId<HTMLDivElement>("agentsList");
  const credentialsList = byId<HTMLDivElement>("credentialsList");
  const intentsList = byId<HTMLDivElement>("intentsList");
  const credentialForm = byId<HTMLFormElement>("credentialForm");
  const agentCreateForm = byId<HTMLFormElement>("agentCreateForm");
  const intentPanel = byId<HTMLElement>("intentPanel");
  const credentialHint = byId<HTMLDivElement>("credentialAgentHint");
  const reveal = byId<HTMLDivElement>("credentialReveal");
  let agents: Agent[] = [];
  let selectedAgentId: string | null = null;
  let busy = false;

  const role = (): OrganizationRole | undefined => {
    const value = context.getRole();
    return value === "OWNER" || value === "ADMIN" || value === "OPERATOR" || value === "VIEWER" ? value : undefined;
  };
  const canAdmin = (): boolean => role() === "OWNER" || role() === "ADMIN";
  const canDecide = canAdmin;
  const canReadIntents = (): boolean => role() === "OWNER" || role() === "ADMIN" || role() === "OPERATOR";
  agentCreateForm.hidden = !canAdmin();
  intentPanel.hidden = !canReadIntents();

  function notify(text: string, error = false) {
    message.textContent = text;
    message.className = "console-message" + (error ? " error" : " success");
  }

  async function api(path: string, init: RequestInit = {}): Promise<any> {
    const token = context.getToken();
    const organizationId = context.getOrganizationId();
    if (!token || !organizationId) throw new Error("Authenticate and select an organization first.");
    const response = await fetch(context.getBase() + path, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
        "X-Organization-Id": organizationId,
        ...(init.headers ?? {}),
      },
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const reason = Array.isArray(data.message) ? data.message.join(", ") : data.message;
      throw new Error(reason || "AION X API request failed (" + response.status + ").");
    }
    return data;
  }

  function renderAgents() {
    if (!agents.length) {
      agentsList.innerHTML = '<div class="empty-state">No agents yet. Create one; it starts PAUSED.</div>';
      return;
    }
    agentsList.innerHTML = agents.map((agent) => `
      <div class="agent-row ${selectedAgentId === agent.id ? "selected" : ""}">
        <div class="agent-row-main"><b>${escapeHtml(agent.name)}</b><small>${escapeHtml(agent.id)}</small><span class="status-pill ${agent.status.toLowerCase()}">${agent.status}</span></div>
        <div class="agent-row-actions">
          <button class="text-action" data-select-agent="${escapeHtml(agent.id)}">Credentials</button>
          ${canAdmin() && agent.status === "PAUSED" ? `<button class="text-action" data-agent-status="ACTIVE" data-agent-id="${escapeHtml(agent.id)}">Activate</button>` : ""}
          ${canAdmin() && agent.status === "ACTIVE" ? `<button class="text-action" data-agent-status="PAUSED" data-agent-id="${escapeHtml(agent.id)}">Pause</button>` : ""}
          ${canAdmin() && agent.status !== "REVOKED" ? `<button class="text-action danger" data-agent-status="REVOKED" data-agent-id="${escapeHtml(agent.id)}">Revoke</button>` : ""}
        </div>
      </div>`).join("");
  }

  function renderCredentials(items: Credential[]) {
    if (!items.length) {
      credentialsList.innerHTML = '<div class="empty-state">No credentials issued for this agent.</div>';
      return;
    }
    credentialsList.innerHTML = items.map((item) => `
      <div class="credential-row">
        <div><b>${escapeHtml(item.name)}</b><small>Expires ${escapeHtml(dateLabel(item.expiresAt))}</small><small>Last used ${escapeHtml(dateLabel(item.lastUsedAt))}</small></div>
        <div class="credential-row-actions"><span class="status-pill ${item.revokedAt ? "revoked" : new Date(item.expiresAt).getTime() <= Date.now() ? "expired" : "active"}">${item.revokedAt ? "REVOKED" : new Date(item.expiresAt).getTime() <= Date.now() ? "EXPIRED" : "ACTIVE"}</span>
        ${canAdmin() && !item.revokedAt && new Date(item.expiresAt).getTime() > Date.now() ? `<button class="text-action danger" data-revoke-credential="${escapeHtml(item.id)}">Revoke</button>` : ""}</div>
      </div>`).join("");
  }

  function renderIntents(items: PaymentIntent[]) {
    if (!items.length) {
      intentsList.innerHTML = '<div class="empty-state">No payment intents match this filter.</div>';
      return;
    }
    intentsList.innerHTML = items.map((item) => `
      <div class="intent-row">
        <div class="intent-main"><b>${escapeHtml(item.agent?.name ?? "Agent")} · ${escapeHtml(item.amount)} ${escapeHtml(item.assetCode)}</b>
          <small>${escapeHtml(item.network)} · ${escapeHtml(item.status)} · ${escapeHtml(dateLabel(item.createdAt))}</small>
          <small>Recipient: ${escapeHtml(item.recipient)}</small>
          <small>Requester: ${item.requestedByAgentId ? "Agent " + escapeHtml(item.requestedByAgentId) : "Human " + escapeHtml(item.requestedByUserId ?? "unknown")}</small>
          <small>Expires: ${escapeHtml(dateLabel(item.expiresAt))}</small>
          ${item.stellarTransactionHash ? `<small>Transaction: <a target="_blank" rel="noreferrer" href="https://stellar.expert/explorer/testnet/tx/${encodeURIComponent(item.stellarTransactionHash)}">${escapeHtml(item.stellarTransactionHash)}</a></small>` : ""}
        </div>
        <div class="intent-actions">
          <span class="status-pill ${escapeHtml(item.status.toLowerCase())}">${escapeHtml(item.status)}</span>
          ${canDecide() && item.status === "PENDING_APPROVAL" ? `<button class="text-action" data-decision="APPROVE" data-intent-id="${escapeHtml(item.id)}">Approve</button><button class="text-action danger" data-decision="REJECT" data-intent-id="${escapeHtml(item.id)}">Reject</button>` : ""}
        </div>
      </div>`).join("");
  }

  async function loadAgents() {
    agents = await api("/organizations/current/agents") as Agent[];
    renderAgents();
    if (selectedAgentId && !agents.some((agent) => agent.id === selectedAgentId)) selectedAgentId = null;
    if (!selectedAgentId) {
      const active = agents.find((agent) => agent.status === "ACTIVE");
      if (active) selectedAgentId = active.id;
    }
    await loadCredentials();
  }

  async function loadCredentials() {
    if (!canAdmin()) {
      credentialHint.hidden = false;
      credentialHint.textContent = "ADMIN or OWNER role is required to manage credentials.";
      credentialForm.hidden = true;
      credentialsList.innerHTML = '<div class="empty-state">Credential metadata is restricted to organization administrators.</div>';
      return;
    }
    if (!selectedAgentId) {
      credentialHint.hidden = false;
      credentialHint.textContent = "Select an active agent to manage credentials.";
      credentialForm.hidden = true;
      credentialsList.innerHTML = '<div class="empty-state">No agent selected.</div>';
      return;
    }
    const selected = agents.find((agent) => agent.id === selectedAgentId);
    credentialHint.hidden = false;
    credentialHint.textContent = selected ? selected.name + " · " + selected.status : "Selected agent";
    credentialForm.hidden = !(canAdmin() && selected?.status === "ACTIVE");
    const items = await api("/organizations/current/agents/" + encodeURIComponent(selectedAgentId) + "/credentials") as Credential[];
    renderCredentials(items);
  }

  async function loadIntents() {
    const status = byId<HTMLSelectElement>("intentStatus").value;
    const suffix = status ? "?status=" + encodeURIComponent(status) : "";
    const items = await api("/organizations/current/payment-authorizations" + suffix) as PaymentIntent[];
    renderIntents(items);
  }

  async function loadAudit() {
    const items = await api("/organizations/current/audit-events?take=50") as AuditEvent[];
    const list = byId<HTMLDivElement>("auditList");
    if (!items.length) {
      list.innerHTML = '<div class="empty-state">No audit events recorded for this organization.</div>';
      return;
    }
    list.innerHTML = items.map((item) => `
      <div class="audit-row">
        <div><b>${escapeHtml(item.action)}</b><small>#${escapeHtml(item.sequence)} · ${escapeHtml(item.resourceType)} · ${escapeHtml(dateLabel(item.occurredAt))}</small>
        <small>Actor: ${item.actorAgentId ? "Agent " + escapeHtml(item.actorAgentId) : "User " + escapeHtml(item.actorUserId ?? "system")}</small>
        <small>Event hash: <code>${escapeHtml(item.eventHash)}</code></small></div>
      </div>`).join("");
  }

  async function refresh() {
    if (busy) return;
    if (!context.getToken()) {
      notify("Authenticate with the AION X API first.", true);
      return;
    }
    busy = true;
    agentCreateForm.hidden = !canAdmin();
    intentPanel.hidden = !canReadIntents();
    verifyButton.hidden = !canAdmin();
    byId<HTMLButtonElement>("consoleRefresh").disabled = true;
    try {
      await loadAgents();
      if (canReadIntents()) await loadIntents();
      else intentsList.innerHTML = '<div class="empty-state">OPERATOR, ADMIN or OWNER role is required to view payment intents.</div>';
      await loadAudit();
      notify("Organization data refreshed.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not refresh organization data.", true);
    } finally {
      busy = false;
      byId<HTMLButtonElement>("consoleRefresh").disabled = false;
    }
  }

  byId<HTMLButtonElement>("consoleRefresh").addEventListener("click", () => void refresh());
  byId<HTMLButtonElement>("auditRefresh").addEventListener("click", () => void loadAudit().then(() => notify("Audit history loaded.")).catch((error: unknown) => notify(error instanceof Error ? error.message : "Could not load audit history.", true)));
  const verifyButton = byId<HTMLButtonElement>("auditVerify");
  verifyButton.hidden = !canAdmin();
  verifyButton.addEventListener("click", async () => {
    if (!canAdmin()) return notify("ADMIN or OWNER role is required to verify the audit chain.", true);
    verifyButton.disabled = true;
    try {
      const result = await api("/organizations/current/audit-events/verify") as { verified: boolean; complete: boolean; checked: number; reason: string };
      const output = byId<HTMLDivElement>("auditVerification");
      output.textContent = (result.verified && result.complete ? "VERIFIED" : "NOT VERIFIED") + " · " + result.checked + " events · " + result.reason;
      output.className = "console-message " + (result.verified && result.complete ? "success" : "error");
      notify(result.verified && result.complete ? "Audit chain integrity verified." : "Audit chain verification requires investigation.", !(result.verified && result.complete));
    } catch (error) {
      notify(error instanceof Error ? error.message : "Audit verification failed.", true);
    } finally {
      verifyButton.disabled = false;
    }
  });
  byId<HTMLButtonElement>("intentRefresh").addEventListener("click", () => { if (canReadIntents()) void loadIntents().catch((error: unknown) => notify(error instanceof Error ? error.message : "Could not load intents.", true)); else notify("OPERATOR role or higher is required.", true); });
  byId<HTMLSelectElement>("intentStatus").addEventListener("change", () => { if (canReadIntents()) void loadIntents().catch((error: unknown) => notify(error instanceof Error ? error.message : "Could not load intents.", true)); });

  byId<HTMLFormElement>("agentCreateForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!canAdmin()) return notify("ADMIN or OWNER role is required to create agents.", true);
    const submit = (event.currentTarget as HTMLFormElement).querySelector<HTMLButtonElement>("button[type=submit]");
    if (submit) submit.disabled = true;
    try {
      await api("/organizations/current/agents", { method: "POST", body: JSON.stringify({
        name: byId<HTMLInputElement>("newAgentName").value.trim(),
        description: byId<HTMLInputElement>("newAgentDescription").value.trim(),
        status: "PAUSED",
      }) });
      byId<HTMLInputElement>("newAgentName").value = "";
      byId<HTMLInputElement>("newAgentDescription").value = "";
      notify("Agent created in PAUSED state.");
      await loadAgents();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Agent creation failed.", true);
    } finally {
      if (submit) submit.disabled = false;
    }
  });

  agentsList.addEventListener("click", async (event) => {
    const target = event.target as HTMLElement;
    const select = target.closest<HTMLElement>("[data-select-agent]");
    const statusButton = target.closest<HTMLButtonElement>("[data-agent-status]");
    try {
      if (select) {
        selectedAgentId = select.dataset.selectAgent ?? null;
        renderAgents();
        await loadCredentials();
        return;
      }
      if (statusButton) {
        if (!canAdmin()) throw new Error("ADMIN or OWNER role is required to change agent status.");
        const id = statusButton.dataset.agentId ?? "";
        const status = statusButton.dataset.agentStatus ?? "";
        if (!window.confirm("Change this agent to " + status + "? Active credentials will be revoked when it is paused or revoked.")) return;
        statusButton.disabled = true;
        await api("/organizations/current/agents/" + encodeURIComponent(id) + "/status", { method: "PATCH", body: JSON.stringify({ status }) });
        if (selectedAgentId === id && status !== "ACTIVE") selectedAgentId = null;
        notify("Agent status updated to " + status + ".");
        await loadAgents();
      }
    } catch (error) {
      notify(error instanceof Error ? error.message : "Agent action failed.", true);
    }
  });

  credentialForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!canAdmin() || !selectedAgentId) return notify("Select an ACTIVE agent and use an ADMIN or OWNER account.", true);
    const submit = credentialForm.querySelector<HTMLButtonElement>("button[type=submit]");
    if (submit) submit.disabled = true;
    try {
      const result = await api("/organizations/current/agents/" + encodeURIComponent(selectedAgentId) + "/credentials", {
        method: "POST",
        body: JSON.stringify({
          name: byId<HTMLInputElement>("credentialName").value.trim(),
          expiresInDays: Number(byId<HTMLSelectElement>("credentialExpiry").value),
        }),
      }) as { token: string; warning?: string; credential: Credential };
      byId<HTMLInputElement>("credentialName").value = "";
      reveal.hidden = false;
      reveal.innerHTML = `<div class="reveal-card"><b>Copy this credential now — it is shown once.</b><code id="newCredentialToken">${escapeHtml(result.token)}</code><p>${escapeHtml(result.warning ?? "The token cannot be retrieved again.")}</p><button id="copyCredential" class="btn secondary">Copy token</button><button id="closeCredential" class="text-action">Close</button></div>`;
      byId<HTMLButtonElement>("copyCredential").addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(result.token); notify("Credential copied. Store it in your agent runtime secret manager."); }
        catch { notify("Clipboard unavailable. Select and copy the token manually.", true); }
      });
      byId<HTMLButtonElement>("closeCredential").addEventListener("click", () => { reveal.hidden = true; reveal.replaceChildren(); });
      notify("Credential issued. Store it securely; AION X will not show it again.");
      await loadCredentials();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Credential issuance failed.", true);
    } finally {
      if (submit) submit.disabled = false;
    }
  });

  credentialsList.addEventListener("click", async (event) => {
    const target = event.target as HTMLElement;
    const button = target.closest<HTMLButtonElement>("[data-revoke-credential]");
    if (!button || !selectedAgentId) return;
    if (!canAdmin()) return notify("ADMIN or OWNER role is required to revoke credentials.", true);
    if (!window.confirm("Revoke this agent credential immediately?")) return;
    button.disabled = true;
    try {
      await api("/organizations/current/agents/" + encodeURIComponent(selectedAgentId) + "/credentials/" + encodeURIComponent(button.dataset.revokeCredential ?? "") + "/revoke", { method: "POST" });
      notify("Credential revoked.");
      await loadCredentials();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Credential revocation failed.", true);
    }
  });

  intentsList.addEventListener("click", async (event) => {
    const target = event.target as HTMLElement;
    const button = target.closest<HTMLButtonElement>("[data-decision]");
    if (!button) return;
    if (!canDecide()) return notify("An ADMIN or OWNER must decide payment requests.", true);
    const decision = button.dataset.decision ?? "";
    const id = button.dataset.intentId ?? "";
    if (!window.confirm(decision + " this payment intent? This action is recorded in the audit trail.")) return;
    button.disabled = true;
    try {
      await api("/organizations/current/payment-authorizations/" + encodeURIComponent(id) + "/decision", {
        method: "POST", body: JSON.stringify({ decision, reason: "Decision made in AION X Operations Console." }),
      });
      notify("Payment intent " + decision.toLowerCase() + "d.");
      await loadIntents();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Payment decision failed.", true);
    }
  });

  const tab = document.getElementById("tabConsole");
  tab?.addEventListener("click", () => { if (context.getToken()) void refresh(); });
}
