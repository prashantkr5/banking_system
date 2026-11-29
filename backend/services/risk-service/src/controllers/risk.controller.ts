import { Request, Response } from 'express';
import { RiskService } from '../services/risk.service.js';
import { ApiResponse, Currency } from '@banking/shared';

export class RiskController {
  constructor(private readonly riskService: RiskService = new RiskService()) {}

  evaluate = async (req: Request, res: Response): Promise<void> => {
    const { accountId, customerId, amountMinor, currency } = req.body;

    const evaluation = await this.riskService.evaluateTransaction({
      accountId,
      customerId,
      amountMinor,
      currency: (currency || 'USD') as Currency,
    });

    const response: ApiResponse = {
      success: true,
      message: evaluation.isApproved ? 'Risk evaluation passed' : 'Risk evaluation rejected',
      data: evaluation,
    };
    res.status(200).json(response);
  };

  listRules = async (_req: Request, res: Response): Promise<void> => {
    const rules = await this.riskService.listRules();

    const response: ApiResponse = {
      success: true,
      data: { rules },
    };
    res.status(200).json(response);
  };

  listEvaluations = async (req: Request, res: Response): Promise<void> => {
    const limit = Number(req.query.limit) || 50;
    const evaluations = await this.riskService.listEvaluations(limit);

    const response: ApiResponse = {
      success: true,
      data: { evaluations },
    };
    res.status(200).json(response);
  };
}
