import { prisma } from '../config/database.js';
import { RiskRule, DailyAccountVelocity, RiskEvaluation, RiskDecision, Prisma } from '../../generated/prisma/index.js';

export class RiskRepository {
  async getActiveRules(): Promise<RiskRule[]> {
    return prisma.riskRule.findMany({
      where: { isEnabled: true },
    });
  }

  async findRuleByCode(code: string): Promise<RiskRule | null> {
    return prisma.riskRule.findUnique({
      where: { code },
    });
  }

  async upsertRule(code: string, name: string, thresholdValue: bigint, description?: string): Promise<RiskRule> {
    return prisma.riskRule.upsert({
      where: { code },
      update: { name, thresholdValue, description, isEnabled: true },
      create: { code, name, thresholdValue, description, isEnabled: true },
    });
  }

  async getDailyVelocity(accountId: string, date: string): Promise<DailyAccountVelocity | null> {
    return prisma.dailyAccountVelocity.findUnique({
      where: { accountId_date: { accountId, date } },
    });
  }

  async incrementDailyVelocity(accountId: string, date: string, amountMinor: bigint): Promise<DailyAccountVelocity> {
    return prisma.dailyAccountVelocity.upsert({
      where: { accountId_date: { accountId, date } },
      update: {
        totalAmountMinor: { increment: amountMinor },
        transferCount: { increment: 1 },
      },
      create: {
        accountId,
        date,
        totalAmountMinor: amountMinor,
        transferCount: 1,
      },
    });
  }

  async recordEvaluation(
    accountId: string,
    customerId: string,
    amountMinor: bigint,
    currency: string,
    decision: RiskDecision,
    triggeredRules: string[],
    reason?: string
  ): Promise<RiskEvaluation> {
    return prisma.riskEvaluation.create({
      data: {
        accountId,
        customerId,
        amountMinor,
        currency,
        decision,
        triggeredRules,
        reason,
      },
    });
  }

  async listEvaluations(take: number = 50): Promise<RiskEvaluation[]> {
    return prisma.riskEvaluation.findMany({
      orderBy: { createdAt: 'desc' },
      take,
    });
  }
}
