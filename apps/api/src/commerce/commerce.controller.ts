import {
  BadRequestException, Body, Controller, Get, Inject, Param, Patch, Post, Query, Req, SetMetadata, UseGuards,
} from "@nestjs/common";
import { OrganizationAccessGuard, MINIMUM_ROLE_KEY } from "../identity/organization-access.guard";
import { CommerceService } from "./commerce.service";

type OrgRequest = { organizationContext: { organizationId: string; userId: string } };

@Controller("commerce")
@UseGuards(OrganizationAccessGuard)
export class CommerceController {
  constructor(@Inject(CommerceService) private readonly commerce: CommerceService) {}

  @Get("merchant")
  merchant(@Req() req: OrgRequest) {
    return this.commerce.getMerchant(req.organizationContext.organizationId);
  }

  @Post("merchant")
  @SetMetadata(MINIMUM_ROLE_KEY, "ADMIN")
  createMerchant(@Req() req: OrgRequest, @Body() body: Record<string, unknown>) {
    if (typeof body.displayName !== "string" || typeof body.publicSlug !== "string" ||
        (body.contactEmail !== undefined && typeof body.contactEmail !== "string")) {
      throw new BadRequestException("displayName, publicSlug and optional contactEmail are required.");
    }
    return this.commerce.createMerchant({
      ...req.organizationContext, displayName: body.displayName, publicSlug: body.publicSlug,
      contactEmail: body.contactEmail as string | undefined,
    });
  }

  @Patch("merchant/status")
  @SetMetadata(MINIMUM_ROLE_KEY, "ADMIN")
  merchantStatus(@Req() req: OrgRequest, @Body() body: Record<string, unknown>) {
    if (body.status !== "ACTIVE" && body.status !== "SUSPENDED") {
      throw new BadRequestException("status must be ACTIVE or SUSPENDED.");
    }
    return this.commerce.setMerchantStatus({ ...req.organizationContext, status: body.status });
  }

  @Post("invoices")
  @SetMetadata(MINIMUM_ROLE_KEY, "OPERATOR")
  createInvoice(@Req() req: OrgRequest, @Body() body: Record<string, unknown>) {
    if (typeof body.invoiceNumber !== "string" || typeof body.customerReference !== "string" ||
        typeof body.currencyCode !== "string" || typeof body.idempotencyKey !== "string" ||
        !Array.isArray(body.lineItems) ||
        (body.customerEmail !== undefined && typeof body.customerEmail !== "string") ||
        (body.dueAt !== undefined && typeof body.dueAt !== "string")) {
      throw new BadRequestException("Invoice number, customer reference, currency, lineItems and idempotency key are required.");
    }
    return this.commerce.createInvoice({
      ...req.organizationContext, invoiceNumber: body.invoiceNumber,
      customerReference: body.customerReference, currencyCode: body.currencyCode,
      idempotencyKey: body.idempotencyKey, lineItems: body.lineItems,
      customerEmail: body.customerEmail as string | undefined, dueAt: body.dueAt as string | undefined,
    });
  }

  @Get("invoices")
  invoices(@Req() req: OrgRequest, @Query("limit") limit?: string) {
    if (limit !== undefined && !/^[1-9][0-9]{0,2}$/u.test(limit)) {
      throw new BadRequestException("limit must be an integer from 1 to 100.");
    }
    const parsed = limit === undefined ? 50 : Number(limit);
    if (parsed > 100) throw new BadRequestException("limit must be an integer from 1 to 100.");
    return this.commerce.listInvoices(req.organizationContext.organizationId, parsed);
  }

  @Post("invoices/:invoiceId/issue")
  @SetMetadata(MINIMUM_ROLE_KEY, "OPERATOR")
  issueInvoice(@Req() req: OrgRequest, @Param("invoiceId") invoiceId: string) {
    return this.commerce.setInvoiceStatus({ ...req.organizationContext, invoiceId, status: "ISSUED" });
  }

  @Post("invoices/:invoiceId/void")
  @SetMetadata(MINIMUM_ROLE_KEY, "ADMIN")
  voidInvoice(@Req() req: OrgRequest, @Param("invoiceId") invoiceId: string) {
    return this.commerce.setInvoiceStatus({ ...req.organizationContext, invoiceId, status: "VOID" });
  }
}
