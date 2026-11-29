import { Request, Response } from 'express';
import { AccountService } from '../services/account.service.js';
import { ApiResponse, UnauthorizedError, Currency } from '@banking/shared';

export class AccountController {
  constructor(private readonly accountService: AccountService = new AccountService()) {}

  createAccount = async (req: Request, res: Response): Promise<void> => {
    const { customerId, accountType, currency, initialDeposit } = req.body;

    const account = await this.accountService.createAccount({
      customerId,
      accountType,
      currency: (currency || 'USD') as Currency,
      initialDepositDecimal: initialDeposit || 0,
    });

    const response: ApiResponse = {
      success: true,
      message: 'Bank account opened successfully',
      data: { account },
    };
    res.status(201).json(response);
  };

  getAccountById = async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const account = await this.accountService.getAccountById(id!);

    const response: ApiResponse = {
      success: true,
      data: { account },
    };
    res.status(200).json(response);
  };

  getAccountsByCustomer = async (req: Request, res: Response): Promise<void> => {
    const { customerId } = req.params;
    const accounts = await this.accountService.getAccountsByCustomerId(customerId!);

    const response: ApiResponse = {
      success: true,
      data: { accounts },
    };
    res.status(200).json(response);
  };

  getAccountHistory = async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const history = await this.accountService.getAccountHistory(id!);

    const response: ApiResponse = {
      success: true,
      data: { history },
    };
    res.status(200).json(response);
  };

  // Saga Step 1: Reserve Funds
  reserveFunds = async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const { amountMinor, referenceId, reason } = req.body;

    const result = await this.accountService.reserveFunds(
      id!,
      amountMinor,
      referenceId,
      reason
    );

    const response: ApiResponse = {
      success: true,
      message: 'Funds successfully reserved on account',
      data: result,
    };
    res.status(200).json(response);
  };

  // Saga Compensation: Release Funds
  releaseFunds = async (req: Request, res: Response): Promise<void> => {
    const { referenceId } = req.body;
    const result = await this.accountService.releaseFunds(referenceId);

    const response: ApiResponse = {
      success: true,
      message: 'Funds hold released',
      data: result,
    };
    res.status(200).json(response);
  };

  // Saga Step 2: Settle Debit
  settleDebit = async (req: Request, res: Response): Promise<void> => {
    const { referenceId } = req.body;
    const result = await this.accountService.settleDebit(referenceId);

    const response: ApiResponse = {
      success: true,
      message: 'Debit settled successfully',
      data: result,
    };
    res.status(200).json(response);
  };

  // Saga Step 3: Credit Account
  creditAccount = async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const { amountMinor, referenceId, operation } = req.body;

    const result = await this.accountService.creditAccount(
      id!,
      amountMinor,
      referenceId,
      operation
    );

    const response: ApiResponse = {
      success: true,
      message: 'Account credited successfully',
      data: result,
    };
    res.status(200).json(response);
  };
}
