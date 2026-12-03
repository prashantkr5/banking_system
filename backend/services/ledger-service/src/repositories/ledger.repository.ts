import { prisma } from '../config/database.js';
import { LedgerTransaction, LedgerEntry, EntryType, TransactionStatus, Prisma } from '../../generated/prisma/index.js';

export interface CreateDoubleEntryParams {
  transferId: string;
  sourceAccountId: string;
  destinationAccountId: string;
  amountMinor: bigint;
  currency: string;
  description?: string;
}

export class LedgerRepository {
  async findByTransferId(transferId: string): Promise<(LedgerTransaction & { entries: LedgerEntry[] }) | null> {
    return prisma.ledgerTransaction.findUnique({
      where: { transferId },
      include: { entries: true },
    });
  }

  async findEntriesByAccountId(accountId: string, skip: number = 0, take: number = 50): Promise<LedgerEntry[]> {
    return prisma.ledgerEntry.findMany({
      where: { accountId },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    });
  }

  /**
   * Double-Entry Bookkeeping Transaction:
   * Atomically records:
   * 1. Parent LedgerTransaction
   * 2. Source Account DEBIT entry (-amount)
   * 3. Destination Account CREDIT entry (+amount)
   */
  async recordDoubleEntry(params: CreateDoubleEntryParams): Promise<LedgerTransaction & { entries: LedgerEntry[] }> {
    return prisma.$transaction(async (tx) => {
      // Create transaction header
      const transaction = await tx.ledgerTransaction.create({
        data: {
          transferId: params.transferId,
          currency: params.currency,
          totalAmountMinor: params.amountMinor,
          description: params.description,
          status: TransactionStatus.POSTED,
        },
      });

      // Entry 1: DEBIT source account
      const debitEntry = await tx.ledgerEntry.create({
        data: {
          transactionId: transaction.id,
          accountId: params.sourceAccountId,
          entryType: EntryType.DEBIT,
          amountMinor: params.amountMinor,
          currency: params.currency,
        },
      });

      // Entry 2: CREDIT destination account
      const creditEntry = await tx.ledgerEntry.create({
        data: {
          transactionId: transaction.id,
          accountId: params.destinationAccountId,
          entryType: EntryType.CREDIT,
          amountMinor: params.amountMinor,
          currency: params.currency,
        },
      });

      return {
        ...transaction,
        entries: [debitEntry, creditEntry],
      };
    });
  }
}
