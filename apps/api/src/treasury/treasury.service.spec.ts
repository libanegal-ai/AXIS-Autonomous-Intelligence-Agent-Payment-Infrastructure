import assert from "node:assert/strict";
import { test } from "node:test";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { TreasuryService } from "./treasury.service";

test("treasury balances use posted entries and each account's normal balance", async () => {
  let entryWhere: unknown;
  const accounts = [
    { id: "asset-1", code: "1000", name: "Cash", assetCode: "XLM", accountType: "ASSET", normalBalance: "DEBIT", isActive: true },
    { id: "liability-1", code: "2000", name: "Payable", assetCode: "XLM", accountType: "LIABILITY", normalBalance: "CREDIT", isActive: true },
  ];
  const entries = [
    { accountId: "asset-1", assetCode: "XLM", direction: "DEBIT", amount: new Prisma.Decimal("12.5") },
    { accountId: "asset-1", assetCode: "XLM", direction: "CREDIT", amount: new Prisma.Decimal("2.5") },
    { accountId: "liability-1", assetCode: "XLM", direction: "DEBIT", amount: new Prisma.Decimal("1") },
    { accountId: "liability-1", assetCode: "XLM", direction: "CREDIT", amount: new Prisma.Decimal("5") },
  ];
  const prisma = {
    ledgerAccount: { findMany: async () => accounts },
    ledgerEntry: { findMany: async (args: { where: unknown }) => { entryWhere = args.where; return entries; } },
  } as unknown as PrismaService;
  const service = new TreasuryService(prisma);
  const balances = await service.listBalances("org-1");

  assert.equal(balances[0]?.balance, "10");
  assert.equal(balances[1]?.balance, "4");
  assert.deepEqual(entryWhere, {
    account: { organizationId: "org-1" },
    journal: { organizationId: "org-1", status: "POSTED" },
  });
});

test("treasury journal limit rejects malformed and out-of-range values", async () => {
  const prisma = {
    ledgerJournal: { findMany: async () => [] },
  } as unknown as PrismaService;
  const service = new TreasuryService(prisma);
  await assert.rejects(service.listJournals("org-1", "0"), /limit must be an integer/u);
  await assert.rejects(service.listJournals("org-1", "101"), /limit must be an integer/u);
});
