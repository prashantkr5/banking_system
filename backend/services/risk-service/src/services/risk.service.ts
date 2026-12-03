import { RiskRepository } from '../repositories/risk.repository.js';
import { env } from '../config/env.js';
import { RiskDecision } from '../../generated/prisma/index.js';
import { MoneyUtil, Currency } from '@banking/shared';

export interface EvaluateRiskDto {
  accountId: string;
  customerId: string;
  amountMinor: number;
  currency: Currency;
}

export class RiskService {
  constructor(private readonly riskRepo: RiskRepository = new RiskRepository()) {}

  async evaluateTransaction(dto: EvaluateRiskDto) {
    const today = new Date().toISOString().split('T')[0]!;
    const amountBig = BigInt(dto.amountMinor);

    const triggeredRules: string[] = [];
    let isApproved = true;
    let reason: string | undefined;

    // Rule 1: Single transaction limit check
    const singleLimit = BigInt(env.MAX_SINGLE_TRANSFER_CENTS);
    if (amountBig > singleLimit) {
      isApproved = false;
      triggeredRules.push('MAX_SINGLE_TRANSFER_EXCEEDED');
      reason = `Transfer amount ${MoneyUtil.format(dto.amountMinor, dto.currency)} exceeds single transaction limit of ${MoneyUtil.format(singleLimit, dto.currency)}`;
    }

    // Rule 2: Daily cumulative transfer volume check
    const dailyVelocity = await this.riskRepo.getDailyVelocity(dto.accountId, today);
    const currentDailyTotal = dailyVelocity ? dailyVelocity.totalAmountMinor : 0n;
    const dailyLimit = BigInt(env.MAX_DAILY_TRANSFER_CENTS);

    if (currentDailyTotal + amountBig > dailyLimit) {
      isApproved = false;
      triggeredRules.push('MAX_DAILY_VOLUME_EXCEEDED');
      reason = `Transfer exceeds remaining daily limit. Current daily total: ${MoneyUtil.format(currentDailyTotal, dto.currency)}, Daily limit: ${MoneyUtil.format(dailyLimit, dto.currency)}`;
    }

    // Rule 3: Velocity check (max 15 transfers/day)
    if (dailyVelocity && dailyVelocity.transferCount >= 15) {
      isApproved = false;
      triggeredRules.push('MAX_DAILY_FREQUENCY_EXCEEDED');
      reason = 'Maximum daily transfer frequency exceeded (15 transfers/day limit)';
    }

    const decision = isApproved ? RiskDecision.APPROVED : RiskDecision.REJECTED;

    // Record evaluation log
    await this.riskRepo.recordEvaluation(
      dto.accountId,
      dto.customerId,
      amountBig,
      dto.currency,
      decision,
      triggeredRules,
      reason
    );

    // If approved, increment daily velocity
    if (isApproved) {
      await this.riskRepo.incrementDailyVelocity(dto.accountId, today, amountBig);
    }

    return {
      isApproved,
      decision,
      triggeredRules,
      reason,
      evaluatedAt: new Date().toISOString(),
    };
  }

  async listRules() {
    return this.riskRepo.getActiveRules();
  }

  async listEvaluations(limit: number = 50) {
    return this.riskRepo.listEvaluations(limit);
  }
}
