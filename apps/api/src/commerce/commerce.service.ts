import {
  BadRequestException, ConflictException, Inject, Injectable, NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../identity/audit.service";

type InvoiceLine = { description: string; quantity: number; unitAmount: string };

function decimalAmount(value: string): Prisma.Decimal {
  if (!/^(?:0|[1-9][0-9]{0,17})(?:\.[0-9]{1,18})?$/u.test(value)) {
    throw new BadRequestException("Amounts must be positive decimal strings with at most 18 decimal places.");
  }
  const amount = new Prisma.Decimal(value);
  if (!amount.isFinite() || amount.lte(0)) throw new BadRequestException("Amount must be greater than zero.");
  return amount;
}

function parseLines(lines: unknown): { lines: InvoiceLine[]; total: Prisma.Decimal } {
  if (!Array.isArray(lines) || lines.length < 1 || lines.length > 100) {
    throw new BadRequestException("lineItems must contain between 1 and 100 items.");
  }
  const parsed: InvoiceLine[] = [];
  let total = new Prisma.Decimal(0);
  for (const item of lines) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new BadRequestException("Each invoice line must be an object.");
    }
    const row = item as Record<string, unknown>;
    if (typeof row.description !== "string" || !row.description.trim() || row.description.trim().length > 160 ||
        !Number.isSafeInteger(row.quantity) || (row.quantity as number) < 1 || (row.quantity as number) > 10000 ||
        typeof row.unitAmount !== "string") {
      throw new BadRequestException("Each line requires a description, integer quantity (1-10000) and unitAmount decimal string.");
    }
    const unitAmount = decimalAmount(row.unitAmount);
    const quantity = row.quantity as number;
    total = total.plus(unitAmount.mul(quantity));
    parsed.push({ description: row.description.trim(), quantity, unitAmount: unitAmount.toFixed() });
  }
  return { lines: parsed, total };
}

@Injectable()
export class CommerceService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  async getMerchant(organizationId: string) {
    return this.prisma.commerceMerchant.findUnique({ where: { organizationId } });
  }

  async createMerchant(input: {
    organizationId: string; userId: string; displayName: string; publicSlug: string; contactEmail?: string;
  }) {
    const displayName = input.displayName.trim();
    const publicSlug = input.publicSlug.trim().toLowerCase();
    if (!displayName || displayName.length > 100) throw new BadRequestException("displayName must contain 1-100 characters.");
    if (publicSlug.length < 3 || publicSlug.length > 50 || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])$/u.test(publicSlug)) {
      throw new BadRequestException("publicSlug must be 3-50 lowercase letters, numbers or hyphens.");
    }
    if (input.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(input.contactEmail)) {
      throw new BadRequestException("contactEmail must be a valid email address.");
    }
    const existing = await this.prisma.commerceMerchant.findUnique({ where: { organizationId: input.organizationId } });
    if (existing) throw new ConflictException("A merchant profile already exists for this organization.");
    const merchant = await this.prisma.$transaction(async (tx) => {
      const created = await tx.commerceMerchant.create({
        data: {
          organizationId: input.organizationId, displayName, publicSlug,
          contactEmail: input.contactEmail?.trim().toLowerCase(), status: "DRAFT",
        },
      });
      await this.audit.recordInTransaction(tx, {
        organizationId: input.organizationId, actorUserId: input.userId,
        action: "COMMERCE_MERCHANT_CREATED", resourceType: "COMMERCE_MERCHANT", resourceId: created.id,
        metadata: { publicSlug, status: "DRAFT" },
      });
      return created;
    });
    return merchant;
  }

  async setMerchantStatus(input: { organizationId: string; userId: string; status: "ACTIVE" | "SUSPENDED" }) {
    const existing = await this.prisma.commerceMerchant.findUnique({ where: { organizationId: input.organizationId } });
    if (!existing) throw new NotFoundException("Merchant profile not found.");
    if (existing.status === "SUSPENDED" && input.status === "ACTIVE") {
      throw new BadRequestException("A suspended merchant cannot be reactivated through this endpoint.");
    }
    if (existing.status === input.status) return existing;
    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.commerceMerchant.update({
        where: { organizationId: input.organizationId }, data: { status: input.status },
      });
      await this.audit.recordInTransaction(tx, {
        organizationId: input.organizationId, actorUserId: input.userId,
        action: input.status === "SUSPENDED" ? "COMMERCE_MERCHANT_SUSPENDED" : "COMMERCE_MERCHANT_ACTIVATED",
        resourceType: "COMMERCE_MERCHANT", resourceId: existing.id,
        metadata: { previousStatus: existing.status, newStatus: input.status },
      });
      return result;
    });
    return updated;
  }

  async createInvoice(input: {
    organizationId: string; userId: string; invoiceNumber: string; customerReference: string;
    customerEmail?: string; currencyCode: string; lineItems: unknown; idempotencyKey: string; dueAt?: string;
  }) {
    const merchant = await this.prisma.commerceMerchant.findUnique({ where: { organizationId: input.organizationId } });
    if (!merchant || merchant.status !== "ACTIVE") {
      throw new ConflictException("An active merchant profile is required before issuing invoices.");
    }
    const invoiceNumber = input.invoiceNumber.trim();
    const customerReference = input.customerReference.trim();
    const idempotencyKey = input.idempotencyKey.trim();
    const currencyCode = input.currencyCode.trim().toUpperCase();
    if (!invoiceNumber || invoiceNumber.length > 64 || !customerReference || customerReference.length > 160 ||
        !/^[A-Z0-9]{3,12}$/u.test(currencyCode) || !idempotencyKey || idempotencyKey.length > 128) {
      throw new BadRequestException("Invoice number, customer reference, currency code and idempotency key are invalid.");
    }
    if (input.customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(input.customerEmail)) {
      throw new BadRequestException("customerEmail must be a valid email address.");
    }
    const { lines, total } = parseLines(input.lineItems);
    let dueAt: Date | undefined;
    if (input.dueAt !== undefined) {
      dueAt = new Date(input.dueAt);
      if (!Number.isFinite(dueAt.getTime())) throw new BadRequestException("dueAt must be a valid date.");
    }
    const prior = await this.prisma.commerceInvoice.findUnique({
      where: { organizationId_idempotencyKey: { organizationId: input.organizationId, idempotencyKey } },
    });
    if (prior) return prior;
    return this.prisma.$transaction(async (tx) => {
      const invoice = await tx.commerceInvoice.create({
        data: {
          organizationId: input.organizationId, invoiceNumber, customerReference,
          customerEmail: input.customerEmail?.trim().toLowerCase(), currencyCode,
          totalAmount: total, lineItems: lines as unknown as Prisma.InputJsonValue,
          idempotencyKey, dueAt, createdByUserId: input.userId, status: "DRAFT",
        },
      });
      await this.audit.recordInTransaction(tx, {
        organizationId: input.organizationId, actorUserId: input.userId,
        action: "COMMERCE_INVOICE_CREATED", resourceType: "COMMERCE_INVOICE", resourceId: invoice.id,
        metadata: { invoiceNumber, currencyCode, totalAmount: total.toFixed(), status: "DRAFT" },
      });
      return invoice;
    });
  }

  async listInvoices(organizationId: string, limit = 50) {
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new BadRequestException("limit must be an integer from 1 to 100.");
    }
    return this.prisma.commerceInvoice.findMany({
      where: { organizationId }, orderBy: { createdAt: "desc" }, take: limit,
    });
  }

  async setInvoiceStatus(input: { organizationId: string; userId: string; invoiceId: string; status: "ISSUED" | "VOID" }) {
    const existing = await this.prisma.commerceInvoice.findFirst({
      where: { id: input.invoiceId, organizationId: input.organizationId },
    });
    if (!existing) throw new NotFoundException("Invoice not found in this organization.");
    if (existing.status === "VOID") throw new BadRequestException("A void invoice cannot be changed.");
    if (input.status === "ISSUED" && existing.status !== "DRAFT") {
      throw new BadRequestException("Only draft invoices can be issued.");
    }
    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.commerceInvoice.update({
        where: { id: existing.id },
        data: { status: input.status, ...(input.status === "ISSUED" ? { issuedAt: new Date() } : {}) },
      });
      await this.audit.recordInTransaction(tx, {
        organizationId: input.organizationId, actorUserId: input.userId,
        action: input.status === "ISSUED" ? "COMMERCE_INVOICE_ISSUED" : "COMMERCE_INVOICE_VOIDED",
        resourceType: "COMMERCE_INVOICE", resourceId: existing.id,
        metadata: { invoiceNumber: existing.invoiceNumber, previousStatus: existing.status, newStatus: input.status },
      });
      return result;
    });
    return updated;
  }
}
