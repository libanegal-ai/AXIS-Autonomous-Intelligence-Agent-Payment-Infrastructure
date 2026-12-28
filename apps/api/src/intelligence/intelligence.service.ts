import { Inject, Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class IntelligenceService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async paymentOverview(organizationId: string) {
    const generatedAt = new Date();
    const from = new Date(generatedAt.getTime() - 30 * 24 * 60 * 60 * 1000);
    const [groups, policies, total] = await Promise.all([
      this.prisma.paymentIntent.groupBy({
        by: ["status"],
        where: { organizationId, createdAt: { gte: from, lte: generatedAt } },
        _count: { _all: true },
        _sum: { amount: true },
      }),
      this.prisma.paymentPolicy.findMany({
        where: { organizationId },
        orderBy: { assetCode: "asc" },
        select: { network: true, assetCode: true, enabled: true, maxPerTransaction: true, maxDailyTotal: true, approvalCount: true },
      }),
      this.prisma.paymentIntent.aggregate({
        where: { organizationId, createdAt: { gte: from, lte: generatedAt } },
        _count: { _all: true },
        _sum: { amount: true },
      }),
    ]);
    const byStatus = Object.fromEntries(groups.map((group) => [
      group.status,
      { count: group._count._all, amount: (group._sum.amount ?? new Prisma.Decimal(0)).toFixed() },
    ]));
    return {
      window: { from: from.toISOString(), to: generatedAt.toISOString(), days: 30 },
      totals: {
        paymentIntents: total._count._all,
        requestedAmount: (total._sum.amount ?? new Prisma.Decimal(0)).toFixed(),
      },
      byStatus,
      policies,
      evidenceNote: "Operational summary of recorded payment intents and configured policies; not a financial statement, forecast, risk score or on-chain balance.",
    };
  }
}
