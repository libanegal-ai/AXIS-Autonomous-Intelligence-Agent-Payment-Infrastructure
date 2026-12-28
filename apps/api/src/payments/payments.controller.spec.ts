import assert from "node:assert/strict";
import test from "node:test";
import { PaymentsController } from "./payments.controller";
import { PaymentsService } from "./payments.service";

test("human payment endpoint never accepts caller-supplied agent attribution", async () => {
  let captured: Record<string, unknown> | undefined;
  const service = {
    createIntent: async (input: Record<string, unknown>) => {
      captured = input;
      return input;
    },
  };
  const controller = new PaymentsController(service as unknown as PaymentsService);
  await controller.createIntent(
    { organizationContext: { organizationId: "org-1", userId: "user-1" } },
    {
      assetCode: "XLM",
      amount: "1",
      destination: "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF",
      idempotencyKey: "human-payment-intent-key-001",
      agentId: "attacker-controlled-agent-id",
    },
    "127.0.0.1",
  );
  assert.ok(captured);
  assert.equal("agentId" in captured, false);
  assert.equal(captured.userId, "user-1");
});
