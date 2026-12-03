import {
  BadRequestError,
  NotFoundError,
  MoneyUtil,
  Currency,
} from '@banking/shared';
import { LedgerRepository, CreateDoubleEntryParams } from '../repositories/ledger.repository.js';
import { EntryType } from '../../generated/prisma/index.js';

export interface RecordTransactionDto {
  transferId: string;
  sourceAccountId: string;
  destinationAccountId: string;
  amountMinor: number;
  currency: Currency;
  description?: string;
}

export class LedgerService {
  constructor(private readonly ledgerRepo: LedgerRepository = new LedgerRepository()) {}

  async recordTransaction(dto: RecordTransactionDto) {
    if (dto.sourceAccountId === dto.destinationAccountId) {
      throw new BadRequestError('Source and destination accounts in double-entry ledger must be distinct');
    }

    if (dto.amountMinor <= 0) {
      throw new BadRequestError('Transaction amount must be strictly greater than 0');
    }

    // Check for existing transaction (idempotency)
    const existing = await this.ledgerRepo.findByTransferId(dto.transferId);
    if (existing) {
      return this.serializeTransaction(existing);
    }

    const transaction = await this.ledgerRepo.recordDoubleEntry({
      transferId: dto.transferId,
      sourceAccountId: dto.sourceAccountId,
      destinationAccountId: dto.destinationAccountId,
      amountMinor: BigInt(dto.amountMinor),
      currency: dto.currency,
      description: dto.description,
    });

    return this.serializeTransaction(transaction);
  }

  async getTransactionByTransferId(transferId: string) {
    const transaction = await this.ledgerRepo.findByTransferId(transferId);
    if (!transaction) {
      throw new NotFoundError(`Ledger transaction for transfer ${transferId} not found`);
    }
    return this.serializeTransaction(transaction);
  }

  async getEntriesByAccountId(accountId: string, page: number = 1, limit: number = 50) {
    const skip = (page - 1) * limit;
    const entries = await this.ledgerRepo.findEntriesByAccountId(accountId, skip, limit);

    return entries.map((entry) => ({
      id: entry.id,
      transactionId: entry.transactionId,
      accountId: entry.accountId,
      entryType: entry.entryType,
      amountMinor: Number(entry.amountMinor),
      amountFormatted: MoneyUtil.format(entry.amountMinor, entry.currency as Currency),
      currency: entry.currency,
      createdAt: entry.createdAt,
    }));
  }

  /**
   * Double-Entry Invariant Mathematical Verification:
   * Asserts that sum of Debits == sum of Credits for this transaction
   */
  async verifyTransactionBalance(transferId: string) {
    const transaction = await this.getTransactionByTransferId(transferId);

    const debits = transaction.entries
      .filter((e) => e.entryType === EntryType.DEBIT)
      .reduce((sum, e) => sum + e.amountMinor, 0);

    const credits = transaction.entries
      .filter((e) => e.entryType === EntryType.CREDIT)
      .reduce((sum, e) => sum + e.amountMinor, 0);

    const isBalanced = debits === credits;

    return {
      transferId,
      transactionId: transaction.id,
      totalDebitsMinor: debits,
      totalCreditsMinor: credits,
      isBalanced,
      status: isBalanced ? 'VERIFIED_BALANCED' : 'UNBALANCED_DISCREPANCY',
    };
  }

  private serializeTransaction(tx: {
    id: string;
    transferId: string;
    currency: string;
    totalAmountMinor: bigint;
    description: string | null;
    status: string;
    postedAt: Date;
    createdAt: Date;
    entries: Array<{
      id: string;
      transactionId: string;
      accountId: string;
      entryType: EntryType;
      amountMinor: bigint;
      currency: string;
      createdAt: Date;
    }>;
  }) {
    return {
      id: tx.id,
      transferId: tx.transferId,
      currency: tx.currency,
      totalAmountMinor: Number(tx.totalAmountMinor),
      totalAmountFormatted: MoneyUtil.format(tx.totalAmountMinor, tx.currency as Currency),
      description: tx.description,
      status: tx.status,
      postedAt: tx.postedAt,
      entries: tx.entries.map((e) => ({
        id: e.id,
        accountId: e.accountId,
        entryType: e.entryType,
        amountMinor: Number(e.amountMinor),
        amountFormatted: MoneyUtil.format(e.amountMinor, e.currency as Currency),
        currency: e.currency,
        createdAt: e.createdAt,
      })),
    };
  }
}
