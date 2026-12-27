import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import { AuditService } from "../identity/audit.service";

function parseLimit(value?: string): number {
  if (value === undefined) return 50;
  if (!/^[1-9][0-9]{0,2}$/u.test(value)) {
    throw new BadRequestException("limit must be an integer from 1 to 100.");
  }
  const parsed = Number(value);
  if (parsed > 100) throw new BadRequestException("limit must be an integer from 1 to 100.");
  return parsed;
}

function parseBeforeSequence(value?: string): bigint | undefined {
  if (value === undefined) return undefined;
  if (!/^[1-9][0-9]{0,17}$/u.test(value)) {
    throw new BadRequestException("beforeSequence must be a positive integer.");
  }
  return BigInt(value);
}

@Injectable()
export class SentinelService {
  constructor(@Inject(AuditService) private readonly audit: AuditService) {}

  listAuditEvents(organizationId: string, limit?: string, beforeSequence?: string) {
    return this.audit.list(organizationId, parseLimit(limit), parseBeforeSequence(beforeSequence));
  }

  verifyAuditChain(organizationId: string) {
    return this.audit.verify(organizationId);
  }
}
