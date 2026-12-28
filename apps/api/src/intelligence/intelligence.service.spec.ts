import assert from "node:assert/strict";
import { test } from "node:test";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { IntelligenceService } from "./intelligence.service";

test("payment overview aggregates only the selected organisation and preserves decimal precision", async () => {
  const calls: Record<string, unknown> = {};
  const prisma = {
    paymentIntent: {
      groupBy: async (args: unknown) => {
        calls.groupBy = args;
        return [
          { status: "CONFIRMED", _count: { _all: 2 }, _sum: { amount: new Prisma.Decimal("3.125") } },
          { status: "PENDING_APPROVAL", _count: { _all: 1 }, _sum: { amount: new Prisma.Decimal("0.5") } },
        ];
      },
      aggregate: async (args: unknown) => {
        calls.aggregate = args;
        return { _count: { _all: 3 }, _sum: { amount: new Prisma.Decimal("3.625") } };
      },
    },
    paymentPolicy: {
      findMany: async (args: unknown) => {
        calls.policies = args;
        return [{ network: "TESTNET", assetCode: "XLM", enabled: true, maxPerTransaction: new Prisma.Decimal("5"), maxDailyTotal: new Prisma.Decimal("20"), approvalCount: 2 }];
      },
    },
  } as unknown as PrismaService;
  const service = new IntelligenceService(prisma);
  const result = await service.paymentOverview("org-42");

  assert.equal(result.totals.paymentIntents, 3);
  assert.equal(result.totals.requestedAmount, "3.625");
  assert.equal(result.byStatus.CONFIRMED?.amount, "3.125");
  assert.equal(result.byStatus.PENDING_APPROVAL?.count, 1);
  assert.deepEqual(calls.groupBy && (calls.groupBy as { where: unknown }).where && ((calls.groupBy as { where: { organizationId: string } }).where.organizationId), "org-42");
  assert.equal(((calls.aggregate as { where: { organizationId: string } }).where).organizationId, "org-42");
  assert.equal(((calls.policies as { where: { organizationId: string } }).where).organizationId, "org-42");
  assert.equal(result.window.days, 30);
  assert.match(result.evidenceNote, /not a financial statement/u);
});
