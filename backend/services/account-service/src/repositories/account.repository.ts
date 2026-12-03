import { prisma } from '../config/database.js';
import { BankAccount, AccountHold, BalanceHistory, Prisma, AccountStatus, HoldStatus } from '../../generated/prisma/index.js';

export class AccountRepository {
  async findById(id: string): Promise<BankAccount | null> {
    return prisma.bankAccount.findUnique({
      where: { id },
    });
  }

  async findByAccountNumber(accountNumber: string): Promise<BankAccount | null> {
    return prisma.bankAccount.findUnique({
      where: { accountNumber },
    });
  }

  async findByCustomerId(customerId: string): Promise<BankAccount[]> {
    return prisma.bankAccount.findMany({
      where: { customerId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Row-level locking concurrency control:
   * Uses SELECT ... FOR UPDATE to serialize concurrent reads and updates on the specific account row.
   */
  async findByIdWithLock(
    tx: Prisma.TransactionClient,
    id: string
  ): Promise<BankAccount | null> {
    const rows = await tx.$queryRaw<BankAccount[]>`
      SELECT * FROM "bank_accounts"
      WHERE "id" = ${id}
      FOR UPDATE
    `;
    return rows[0] || null;
  }

  async create(data: Prisma.BankAccountCreateInput): Promise<BankAccount> {
    return prisma.bankAccount.create({
      data,
    });
  }

  async updateStatus(id: string, status: AccountStatus): Promise<BankAccount> {
    return prisma.bankAccount.update({
      where: { id },
      data: { status },
    });
  }

  async getAccountHolds(accountId: string): Promise<AccountHold[]> {
    return prisma.accountHold.findMany({
      where: { accountId, status: HoldStatus.ACTIVE },
    });
  }

  async findHoldByReference(referenceId: string): Promise<AccountHold | null> {
    return prisma.accountHold.findUnique({
      where: { referenceId },
    });
  }

  async getAccountHistory(accountId: string, take: number = 50): Promise<BalanceHistory[]> {
    return prisma.balanceHistory.findMany({
      where: { accountId },
      orderBy: { createdAt: 'desc' },
      take,
    });
  }
}
