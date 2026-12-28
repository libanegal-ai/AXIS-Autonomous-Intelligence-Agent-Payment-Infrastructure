import { Injectable } from "@nestjs/common";

const ENDPOINTS = [
  { module: "wallet", method: "GET", path: "/v1/organizations/current", access: "organization-member", purpose: "Resolve the authenticated organisation context." },
  { module: "agents", method: "GET", path: "/v1/agents", access: "organization-member", purpose: "List organisation-scoped agents." },
  { module: "agents", method: "POST", path: "/v1/agents", access: "organization-admin", purpose: "Create a paused agent." },
  { module: "payments", method: "POST", path: "/v1/agent-runtime/agents/{agentId}/payment-intents", access: "agent-credential", purpose: "Submit an agent-originated payment intent for human approval." },
  { module: "treasury", method: "GET", path: "/v1/treasury/summary", access: "organization-member", purpose: "Read organisation ledger summary." },
  { module: "treasury", method: "GET", path: "/v1/treasury/accounts", access: "organization-member", purpose: "Read ledger accounts." },
  { module: "treasury", method: "GET", path: "/v1/treasury/balances", access: "organization-member", purpose: "Read posted-journal balances." },
  { module: "treasury", method: "GET", path: "/v1/treasury/journals", access: "organization-member", purpose: "Read ledger journal history." },
  { module: "sentinel", method: "GET", path: "/v1/sentinel/audit/events", access: "organization-member", purpose: "Read paginated audit evidence." },
  { module: "sentinel", method: "GET", path: "/v1/sentinel/audit/verify", access: "organization-member", purpose: "Verify the organisation audit chain." },
  { module: "intelligence", method: "GET", path: "/v1/intelligence/payment-overview", access: "organization-member", purpose: "Read a 30-day payment-intent overview." },
  { module: "commerce", method: "GET", path: "/v1/commerce/merchant", access: "organization-member", purpose: "Read the organisation merchant profile." },
  { module: "commerce", method: "POST", path: "/v1/commerce/merchant", access: "organization-admin", purpose: "Create a draft merchant profile." },
  { module: "commerce", method: "PATCH", path: "/v1/commerce/merchant/status", access: "organization-admin", purpose: "Activate or suspend a merchant profile." },
  { module: "commerce", method: "POST", path: "/v1/commerce/invoices", access: "organization-operator", purpose: "Create an idempotent draft invoice from validated line items." },
  { module: "commerce", method: "GET", path: "/v1/commerce/invoices", access: "organization-member", purpose: "List organisation invoices." },
  { module: "commerce", method: "POST", path: "/v1/commerce/invoices/{invoiceId}/issue", access: "organization-operator", purpose: "Issue a draft invoice." },
  { module: "commerce", method: "POST", path: "/v1/commerce/invoices/{invoiceId}/void", access: "organization-admin", purpose: "Void an invoice." },
] as const;

@Injectable()
export class ConnectService {
  getCatalog(context: { organizationId: string; organizationName: string; role: string }) {
    return {
      service: "AION X Connect",
      version: "v1",
      organisation: {
        id: context.organizationId,
        name: context.organizationName,
        role: context.role,
      },
      authentication: {
        user: "Authorization: Bearer <session-token>",
        organization: "X-Organization-Id: <organization-uuid>",
        agent: "Agent credential is limited to its granted scopes and expiry.",
      },
      endpoints: ENDPOINTS.map((endpoint) => ({
        ...endpoint,
        path: "/v1" + endpoint.path.replace(/^\/v1/u, ""),
      })),
      capabilities: {
        apiKeySelfService: false,
        webhookManagement: false,
        publishedSdkPackages: false,
        openApiDocument: false,
      },
      security: [
        "Agent credentials may create payment intents only when explicitly scoped.",
        "Agents cannot approve, sign, broadcast, reconcile, or access private keys.",
        "A separate authorised human must approve an agent-originated payment request.",
        "The wallet owner signs the transaction in their own wallet.",
      ],
      note: "This is a live endpoint directory, not an OpenAPI contract, SDK, API-key manager, or webhook delivery service.",
    };
  }
}
