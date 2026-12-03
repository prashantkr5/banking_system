import {
  BadRequestError,
  NotFoundError,
  InsufficientFundsError,
  ConflictError,
  MoneyUtil,
  KAFKA_TOPICS,
  Currency,
} from '@banking/shared';
import { AccountRepository } from '../repositories/account.repository.js';
import { prisma } from '../config/database.js';
import { getKafkaProducer } from '../config/kafka.js';
import { AccountType, AccountStatus, HoldStatus } from '../../generated/prisma/index.js';
import { v4 as uuidv4 } from 'uuid';

export interface CreateAccountDto {
  customerId: string;
  accountType: 'SAVINGS' | 'CHECKING' | 'BUSINESS';
  currency: Currency;
  initialDepositDecimal: number;
}

export class AccountService {
  constructor(private readonly accountRepo: AccountRepository = new AccountRepository()) {}

  async createAccount(dto: CreateAccountDto) {
    const initialDepositMinor = BigInt(MoneyUtil.toMinorUnits(dto.initialDepositDecimal));
    const accountNumber = this.generateAccountNumber();

    const account = await prisma.$transaction(async (tx) => {
      const created = await tx.bankAccount.create({
        data: {
          accountNumber,
          customerId: dto.customerId,
          accountType: dto.accountType as AccountType,
          currency: dto.currency,
          balanceMinor: initialDepositMinor,
          availableBalanceMinor: initialDepositMinor,
          status: AccountStatus.ACTIVE,
        },
      });

      if (initialDepositMinor > 0n) {
        await tx.balanceHistory.create({
          data: {
            accountId: created.id,
            amountMinor: initialDepositMinor,
            previousBalanceMinor: 0n,
            newBalanceMinor: initialDepositMinor,
            operation: 'INITIAL_DEPOSIT',
            referenceId: `init-${created.id}`,
          },
        });
      }

      return created;
    });

    // Publish account.created event
    this.publishAccountEvent(KAFKA_TOPICS.ACCOUNT_CREATED, {
      accountId: account.id,
      customerId: account.customerId,
      accountNumber: account.accountNumber,
      accountType: account.accountType,
      currency: account.currency as Currency,
      initialDepositMinor: Number(initialDepositMinor),
      createdAt: account.createdAt.toISOString(),
    });

    return this.serializeAccount(account);
  }

  async getAccountById(id: string) {
    const account = await this.accountRepo.findById(id);
    if (!account) {
      throw new NotFoundError(`Account with id ${id} not found`);
    }
    return this.serializeAccount(account);
  }

  async getAccountsByCustomerId(customerId: string) {
    const accounts = await this.accountRepo.findByCustomerId(customerId);
    return accounts.map((acc) => this.serializeAccount(acc));
  }

  async getAccountHistory(id: string) {
    await this.getAccountById(id);
    const history = await this.accountRepo.getAccountHistory(id);
    return history.map((item) => ({
      id: item.id,
      accountId: item.accountId,
      amountMinor: Number(item.amountMinor),
      amountFormatted: MoneyUtil.format(item.amountMinor),
      previousBalanceMinor: Number(item.previousBalanceMinor),
      newBalanceMinor: Number(item.newBalanceMinor),
      operation: item.operation,
      referenceId: item.referenceId,
      createdAt: item.createdAt,
    }));
  }

  /**
   * SAGA STEP 1: Atomic funds reservation (Hold)
   * Uses row-level lock (FOR UPDATE) to prevent race conditions & double-spending!
   */
  async reserveFunds(accountId: string, amountMinor: number, referenceId: string, reason?: string) {
    const amountBig = BigInt(amountMinor);

    return prisma.$transaction(async (tx) => {
      // 1. Lock account row
      const account = await this.accountRepo.findByIdWithLock(tx, accountId);
      if (!account) {
        throw new NotFoundError(`Account ${accountId} not found`);
      }

      if (account.status !== AccountStatus.ACTIVE) {
        throw new BadRequestError(`Account is not active (current status: ${account.status})`);
      }

      // Check if referenceId hold already exists (idempotency check)
      const existingHold = await tx.accountHold.findUnique({
        where: { referenceId },
      });
      if (existingHold) {
        if (existingHold.status === HoldStatus.ACTIVE) {
          return { holdId: existingHold.id, status: 'ALREADY_RESERVED' };
        }
        throw new ConflictError(`Hold with reference ${referenceId} is already ${existingHold.status}`);
      }

      // 2. Validate available funds
      if (account.availableBalanceMinor < amountBig) {
        throw new InsufficientFundsError(
          `Insufficient available balance. Required: ${amountMinor}, Available: ${account.availableBalanceMinor}`
        );
      }

      // 3. Deduct from available balance & create hold
      const updatedAvailable = account.availableBalanceMinor - amountBig;
      await tx.bankAccount.update({
        where: { id: accountId },
        data: {
          availableBalanceMinor: updatedAvailable,
          version: { increment: 1 },
        },
      });

      const hold = await tx.accountHold.create({
        data: {
          accountId,
          referenceId,
          amountMinor: amountBig,
          status: HoldStatus.ACTIVE,
          reason: reason || 'Transfer Reservation',
        },
      });

      return {
        holdId: hold.id,
        accountId: hold.accountId,
        referenceId: hold.referenceId,
        amountMinor: Number(hold.amountMinor),
        status: hold.status,
      };
    });
  }

  /**
   * SAGA COMPENSATION: Release reserved funds
   * Reverts hold and restores available balance
   */
  async releaseFunds(referenceId: string) {
    return prisma.$transaction(async (tx) => {
      const hold = await tx.accountHold.findUnique({
        where: { referenceId },
      });

      if (!hold) {
        return { message: 'Hold not found or already released' };
      }

      if (hold.status !== HoldStatus.ACTIVE) {
        return { message: `Hold was already ${hold.status}` };
      }

      const account = await this.accountRepo.findByIdWithLock(tx, hold.accountId);
      if (account) {
        await tx.bankAccount.update({
          where: { id: hold.accountId },
          data: {
            availableBalanceMinor: account.availableBalanceMinor + hold.amountMinor,
            version: { increment: 1 },
          },
        });
      }

      await tx.accountHold.update({
        where: { id: hold.id },
        data: { status: HoldStatus.RELEASED },
      });

      return { status: 'RELEASED', referenceId };
    });
  }

  /**
   * SAGA STEP 2 (Debit Finalization): Settle Hold
   * Deducts from ledger balance and marks hold SETTLED
   */
  async settleDebit(referenceId: string) {
    return prisma.$transaction(async (tx) => {
      const hold = await tx.accountHold.findUnique({
        where: { referenceId },
      });

      if (!hold) {
        throw new NotFoundError(`Hold with reference ${referenceId} not found`);
      }

      if (hold.status === HoldStatus.SETTLED) {
        return { status: 'ALREADY_SETTLED', referenceId };
      }

      if (hold.status !== HoldStatus.ACTIVE) {
        throw new BadRequestError(`Cannot settle hold with status ${hold.status}`);
      }

      const account = await this.accountRepo.findByIdWithLock(tx, hold.accountId);
      if (!account) {
        throw new NotFoundError(`Account ${hold.accountId} not found`);
      }

      const newBalance = account.balanceMinor - hold.amountMinor;

      await tx.bankAccount.update({
        where: { id: account.id },
        data: {
          balanceMinor: newBalance,
          version: { increment: 1 },
        },
      });

      await tx.accountHold.update({
        where: { id: hold.id },
        data: { status: HoldStatus.SETTLED },
      });

      await tx.balanceHistory.create({
        data: {
          accountId: account.id,
          amountMinor: -hold.amountMinor,
          previousBalanceMinor: account.balanceMinor,
          newBalanceMinor: newBalance,
          operation: 'TRANSFER_DEBIT',
          referenceId,
        },
      });

      return {
        status: 'SETTLED',
        accountId: account.id,
        newBalanceMinor: Number(newBalance),
      };
    });
  }

  /**
   * SAGA STEP 3 (Credit Destination): Direct credit operation
   * Atomically credits balance and available balance
   */
  async creditAccount(accountId: string, amountMinor: number, referenceId: string, operation: string = 'TRANSFER_CREDIT') {
    const amountBig = BigInt(amountMinor);

    return prisma.$transaction(async (tx) => {
      // Check idempotency in balance history
      const existingHistory = await tx.balanceHistory.findFirst({
        where: { accountId, referenceId, operation },
      });
      if (existingHistory) {
        return {
          status: 'ALREADY_CREDITED',
          accountId,
          newBalanceMinor: Number(existingHistory.newBalanceMinor),
        };
      }

      const account = await this.accountRepo.findByIdWithLock(tx, accountId);
      if (!account) {
        throw new NotFoundError(`Destination account ${accountId} not found`);
      }

      if (account.status !== AccountStatus.ACTIVE) {
        throw new BadRequestError(`Account is not active (current status: ${account.status})`);
      }

      const newBalance = account.balanceMinor + amountBig;
      const newAvailable = account.availableBalanceMinor + amountBig;

      await tx.bankAccount.update({
        where: { id: account.id },
        data: {
          balanceMinor: newBalance,
          availableBalanceMinor: newAvailable,
          version: { increment: 1 },
        },
      });

      await tx.balanceHistory.create({
        data: {
          accountId: account.id,
          amountMinor: amountBig,
          previousBalanceMinor: account.balanceMinor,
          newBalanceMinor: newBalance,
          operation,
          referenceId,
        },
      });

      return {
        status: 'CREDITED',
        accountId: account.id,
        newBalanceMinor: Number(newBalance),
      };
    });
  }

  private generateAccountNumber(): string {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(1000 + Math.random() * 9000);
    return `10${timestamp}${random}`;
  }

  private serializeAccount(account: {
    id: string;
    accountNumber: string;
    customerId: string;
    accountType: string;
    status: string;
    currency: string;
    balanceMinor: bigint;
    availableBalanceMinor: bigint;
    version: number;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: account.id,
      accountNumber: account.accountNumber,
      customerId: account.customerId,
      accountType: account.accountType,
      status: account.status,
      currency: account.currency,
      balanceMinor: Number(account.balanceMinor),
      balanceFormatted: MoneyUtil.format(account.balanceMinor, account.currency as Currency),
      availableBalanceMinor: Number(account.availableBalanceMinor),
      availableBalanceFormatted: MoneyUtil.format(account.availableBalanceMinor, account.currency as Currency),
      version: account.version,
      createdAt: account.createdAt,
      updatedAt: account.updatedAt,
    };
  }

  private async publishAccountEvent(topic: string, payload: unknown) {
    try {
      const producer = await getKafkaProducer();
      if (producer) {
        await producer.send({
          topic,
          messages: [
            {
              key: (payload as { accountId: string }).accountId,
              value: JSON.stringify({
                eventId: uuidv4(),
                timestamp: new Date().toISOString(),
                producer: 'account-service',
                payload,
              }),
            },
          ],
        });
      }
    } catch (err) {
      console.warn(`[Kafka Error publishing ${topic}]: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
}
