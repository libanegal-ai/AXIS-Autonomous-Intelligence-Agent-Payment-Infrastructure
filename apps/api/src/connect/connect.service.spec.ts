import assert from "node:assert/strict";
import test from "node:test";
import { ConnectService } from "./connect.service";

test("Connect catalog is scoped to the authenticated organisation context", () => {
  const service = new ConnectService();
  const result = service.getCatalog({
    organizationId: "org-123",
    organizationName: "Example Org",
    role: "ADMIN",
  });
  assert.equal(result.organisation.id, "org-123");
  assert.equal(result.organisation.name, "Example Org");
  assert.ok(result.endpoints.some((item) => item.path === "/v1/treasury/balances"));
});

test("Connect catalog discloses capabilities that are not implemented", () => {
  const result = new ConnectService().getCatalog({
    organizationId: "org-123",
    organizationName: "Example Org",
    role: "VIEWER",
  });
  assert.equal(result.capabilities.apiKeySelfService, false);
  assert.equal(result.capabilities.webhookManagement, false);
  assert.equal(result.capabilities.publishedSdkPackages, false);
  assert.equal(result.capabilities.openApiDocument, false);
});

test("Connect catalog documents human approval and wallet-owner signing boundaries", () => {
  const result = new ConnectService().getCatalog({
    organizationId: "org-123",
    organizationName: "Example Org",
    role: "VIEWER",
  });
  assert.ok(result.security.some((item) => item.includes("separate authorised human")));
  assert.ok(result.security.some((item) => item.includes("wallet owner signs")));
});
