import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

function boundedTake(value?: string): number {
  if (value === undefined) return 50;
  if (!/^[1-9][0-9]{0,2}$/u.test(value)) {
    throw new BadRequestException("limit must be an integer from 1 to 100.");
  }
  const parsed = Number(value);
  if (parsed > 100) throw new BadRequestException("limit must be an integer from 1 to 100.");
  return parsed;
}

@Injectable()
export class TreasuryService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async listAccounts(organizationId: string) {
    return this.prisma.ledgerAccount.findMany({
      where: { organizationId },
      orderBy: [{ assetCode: "asc" }, { code: "asc" }],
      select: {
        id: true, code: true, name: true, assetCode: true,
        accountType: true, normalBalance: true, isActive: true, createdAt: true,
      },
    });
  }

  async listBalances(organizationId: string) {
    const accounts = await this.prisma.ledgerAccount.findMany({
      where: { organizationId },
      orderBy: [{ assetCode: "asc" }, { code: "asc" }],
      select: {
        id: true, code: true, name: true, assetCode: true,
        accountType: true, normalBalance: true, isActive: true,
      },
    });
    const entries = await this.prisma.ledgerEntry.findMany({
      where: { account: { organizationId }, journal: { organizationId, status: "POSTED" } },
      select: { accountId: true, assetCode: true, direction: true, amount: true },
    });
    const totals = new Map<string, { debit: Prisma.Decimal; credit: Prisma.Decimal }>();
    for (const entry of entries) {
      const key = entry.accountId + ":" + entry.assetCode;
      const current = totals.get(key) ?? { debit: new Prisma.Decimal(0), credit: new Prisma.Decimal(0) };
      if (entry.direction === "DEBIT") current.debit = current.debit.plus(entry.amount);
      else current.credit = current.credit.plus(entry.amount);
      totals.set(key, current);
    }
    return accounts.map((account) => {
      const total = totals.get(account.id + ":" + account.assetCode) ?? {
        debit: new Prisma.Decimal(0), credit: new Prisma.Decimal(0),
      };
      const balance = account.normalBalance === "DEBIT"
        ? total.debit.minus(total.credit)
        : total.credit.minus(total.debit);
      return {
        accountId: account.id, code: account.code, name: account.name,
        assetCode: account.assetCode, accountType: account.accountType,
        normalBalance: account.normalBalance, isActive: account.isActive,
        debitTotal: total.debit.toFixed(), creditTotal: total.credit.toFixed(),
        balance: balance.toFixed(),
      };
    });
  }

  async listJournals(organizationId: string, limit?: string) {
    return this.prisma.ledgerJournal.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      take: boundedTake(limit),
      select: {
        id: true, reference: true, status: true, description: true,
        createdAt: true, postedAt: true,
        entries: {
          orderBy: { createdAt: "asc" },
          select: {
            id: true, assetCode: true, direction: true, amount: true,
            account: { select: { code: true, name: true, accountType: true } },
          },
        },
      },
    });
  }

  async getSummary(organizationId: string) {
    const [accounts, balances, journals] = await Promise.all([
      this.listAccounts(organizationId),
      this.listBalances(organizationId),
      this.prisma.ledgerJournal.groupBy({
        by: ["status"], where: { organizationId }, _count: { _all: true },
      }),
    ]);
    return {
      accountsCount: accounts.length,
      activeAccountsCount: accounts.filter((account) => account.isActive).length,
      journalCounts: Object.fromEntries(journals.map((item) => [item.status, item._count._all])),
      balances,
      ledgerPostingEnabled: false,
      note: "Read-only treasury view. Journal creation and posting are not exposed by this API.",
    };
  }
}
