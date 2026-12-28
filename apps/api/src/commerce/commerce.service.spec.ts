import assert from "node:assert/strict";
import test from "node:test";
import { ConflictException, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../identity/audit.service";
import { CommerceService } from "./commerce.service";

function serviceWith(prisma: Record<string, unknown>, audit = { recordInTransaction: async () => undefined }) {
  return new CommerceService(prisma as unknown as PrismaService, audit as unknown as AuditService);
}

test("merchant creation rejects unsafe public slugs before persistence", async () => {
  const service = serviceWith({});
  await assert.rejects(
    service.createMerchant({ organizationId: "org", userId: "user", displayName: "Shop", publicSlug: "../admin" }),
    /publicSlug/u,
  );
});

test("invoice creation requires an active merchant profile", async () => {
  const prisma = {
    commerceMerchant: { findUnique: async () => ({ id: "merchant-1", status: "DRAFT" }) },
  };
  const service = serviceWith(prisma);
  await assert.rejects(
    service.createInvoice({
      organizationId: "org", userId: "user", invoiceNumber: "INV-1",
      customerReference: "Customer A", currencyCode: "USD", idempotencyKey: "key-1",
      lineItems: [{ description: "Service", quantity: 1, unitAmount: "10.00" }],
    }),
    (error: unknown) => error instanceof ConflictException,
  );
});

test("invoice creation derives total from validated line items and records audit evidence", async () => {
  let createdData: Record<string, unknown> | undefined;
  let auditRecorded = false;
  const prisma = {
    commerceMerchant: { findUnique: async () => ({ id: "merchant-1", status: "ACTIVE" }) },
    commerceInvoice: { findUnique: async () => null },
    $transaction: async (callback: (tx: Record<string, unknown>) => Promise<unknown>) => callback({
      commerceInvoice: { create: async (args: { data: Record<string, unknown> }) => {
        createdData = args.data;
        return { id: "invoice-1", ...args.data };
      } },
    }),
  };
  const service = serviceWith(prisma, { recordInTransaction: async () => { auditRecorded = true; } });
  await service.createInvoice({
    organizationId: "org", userId: "user", invoiceNumber: "INV-2",
    customerReference: "Customer B", currencyCode: "usd", idempotencyKey: "request-2",
    lineItems: [
      { description: "Consulting", quantity: 2, unitAmount: "12.50" },
      { description: "Support", quantity: 1, unitAmount: "5" },
    ],
  });
  assert.equal((createdData?.totalAmount as { toFixed(): string }).toFixed(), "30");
  assert.equal(createdData?.currencyCode, "USD");
  assert.equal(createdData?.status, "DRAFT");
  assert.equal(auditRecorded, true);
});

test("invoice reads reject limits outside 1-100", async () => {
  const service = serviceWith({});
  await assert.rejects(service.listInvoices("org", 0), /limit must be an integer/u);
  await assert.rejects(service.listInvoices("org", 101), /limit must be an integer/u);
});

test("invoice state changes cannot cross organisation boundaries", async () => {
  const prisma = { commerceInvoice: { findFirst: async () => null } };
  const service = serviceWith(prisma);
  await assert.rejects(
    service.setInvoiceStatus({ organizationId: "org-a", userId: "user-a", invoiceId: "invoice-b", status: "ISSUED" }),
    (error: unknown) => error instanceof NotFoundException,
  );
});
