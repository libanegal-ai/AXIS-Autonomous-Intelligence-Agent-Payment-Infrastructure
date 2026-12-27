import assert from "node:assert/strict";
import { test } from "node:test";
import { AuditService } from "../identity/audit.service";
import { SentinelService } from "./sentinel.service";

test("Sentinel validates pagination and scopes audit reads to the organisation", async () => {
  const calls: unknown[][] = [];
  const audit = {
    list: async (...args: unknown[]) => { calls.push(args); return []; },
    verify: async (organizationId: string) => ({ verified: true, complete: true, checked: 3, organizationId }),
  } as unknown as AuditService;
  const service = new SentinelService(audit);

  await service.listAuditEvents("org-1", "25", "9");
  assert.deepEqual(calls[0], ["org-1", 25, 9n]);
  await assert.rejects(service.listAuditEvents("org-1", "0"), /limit must be an integer/u);
  await assert.rejects(service.listAuditEvents("org-1", "101"), /limit must be an integer/u);
  await assert.rejects(service.listAuditEvents("org-1", "20", "-1"), /beforeSequence must be a positive integer/u);
});

test("Sentinel delegates audit-chain verification for the selected organisation", async () => {
  const audit = {
    list: async () => [],
    verify: async (organizationId: string) => ({ verified: true, complete: true, checked: 3, organizationId }),
  } as unknown as AuditService;
  const service = new SentinelService(audit);
  assert.deepEqual(await service.verifyAuditChain("org-2"), {
    verified: true, complete: true, checked: 3, organizationId: "org-2",
  });
});
