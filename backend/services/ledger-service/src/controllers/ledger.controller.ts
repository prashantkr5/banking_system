import { Request, Response } from 'express';
import { LedgerService } from '../services/ledger.service.js';
import { ApiResponse, Currency } from '@banking/shared';

export class LedgerController {
  constructor(private readonly ledgerService: LedgerService = new LedgerService()) {}

  recordTransaction = async (req: Request, res: Response): Promise<void> => {
    const { transferId, sourceAccountId, destinationAccountId, amountMinor, currency, description } = req.body;

    const result = await this.ledgerService.recordTransaction({
      transferId,
      sourceAccountId,
      destinationAccountId,
      amountMinor,
      currency: (currency || 'USD') as Currency,
      description,
    });

    const response: ApiResponse = {
      success: true,
      message: 'Double-entry transaction posted to immutable ledger',
      data: { transaction: result },
    };
    res.status(201).json(response);
  };

  getTransaction = async (req: Request, res: Response): Promise<void> => {
    const { transferId } = req.params;
    const result = await this.ledgerService.getTransactionByTransferId(transferId!);

    const response: ApiResponse = {
      success: true,
      data: { transaction: result },
    };
    res.status(200).json(response);
  };

  getAccountEntries = async (req: Request, res: Response): Promise<void> => {
    const { accountId } = req.params;
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 50;

    const entries = await this.ledgerService.getEntriesByAccountId(accountId!, page, limit);

    const response: ApiResponse = {
      success: true,
      data: { entries },
    };
    res.status(200).json(response);
  };

  verifyBalance = async (req: Request, res: Response): Promise<void> => {
    const { transferId } = req.params;
    const result = await this.ledgerService.verifyTransactionBalance(transferId!);

    const response: ApiResponse = {
      success: true,
      data: result,
    };
    res.status(200).json(response);
  };
}
