import { Request, Response } from 'express';
import { TransferService } from '../services/transfer.service.js';
import { ApiResponse, UnauthorizedError, Currency } from '@banking/shared';

export class TransferController {
  constructor(private readonly transferService: TransferService = new TransferService()) {}

  initiateTransfer = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Unauthorized');
    }

    const idempotencyKey = req.headers['x-idempotency-key'] as string;
    const { sourceAccountId, destinationAccountId, amount, currency, description } = req.body;

    const transfer = await this.transferService.initiateTransfer({
      idempotencyKey,
      sourceAccountId,
      destinationAccountId,
      amountDecimal: amount,
      currency: (currency || 'USD') as Currency,
      customerId: req.user.userId,
      description,
    });

    const response: ApiResponse = {
      success: true,
      message: 'Transfer completed successfully',
      data: { transfer },
    };
    res.status(200).json(response);
  };

  getTransferById = async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const transfer = await this.transferService.getTransferById(id!);

    const response: ApiResponse = {
      success: true,
      data: { transfer },
    };
    res.status(200).json(response);
  };

  getTransferHistory = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Unauthorized');
    }

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;

    const result = await this.transferService.getTransferHistory(req.user.userId, page, limit);

    const response: ApiResponse = {
      success: true,
      data: { transfers: result.transfers },
      meta: result.meta,
    };
    res.status(200).json(response);
  };
}
