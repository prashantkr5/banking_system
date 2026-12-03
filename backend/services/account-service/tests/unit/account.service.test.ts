import { AccountService } from '../../src/services/account.service.js';
import { AccountRepository } from '../../src/repositories/account.repository.js';
import { prisma } from '../../src/config/database.js';
import { InsufficientFundsError } from '@banking/shared';
import { AccountStatus, AccountType, HoldStatus } from '../../generated/prisma/index.js';

describe('AccountService Unit Tests', () => {
  let mockRepo: jest.Mocked<AccountRepository>;
  let accountService: AccountService;

  const mockTx = prisma as unknown as {
    bankAccount: { create: jest.Mock; update: jest.Mock };
    accountHold: { findUnique: jest.Mock; create: jest.Mock; update: jest.Mock };
    balanceHistory: { create: jest.Mock; findFirst: jest.Mock };
  };

  beforeEach(() => {
    mockRepo = {
      findById: jest.fn(),
      findByAccountNumber: jest.fn(),
      findByCustomerId: jest.fn(),
      findByIdWithLock: jest.fn(),
      create: jest.fn(),
      updateStatus: jest.fn(),
      getAccountHolds: jest.fn(),
      findHoldByReference: jest.fn(),
      getAccountHistory: jest.fn(),
    } as unknown as jest.Mocked<AccountRepository>;

    accountService = new AccountService(mockRepo);
  });

  describe('createAccount', () => {
    it('creates an account with zero balance and generated account number', async () => {
      const now = new Date();
      mockTx.bankAccount.create.mockResolvedValue({
        id: 'acc-1',
        accountNumber: '1012345678',
        customerId: 'cust-1',
        accountType: AccountType.CHECKING,
        status: AccountStatus.ACTIVE,
        currency: 'USD',
        balanceMinor: 0n,
        availableBalanceMinor: 0n,
        version: 1,
        createdAt: now,
        updatedAt: now,
      });

      const result = await accountService.createAccount({
        customerId: 'cust-1',
        accountType: 'CHECKING',
        currency: 'USD',
        initialDepositDecimal: 0,
      });

      expect(result.id).toBe('acc-1');
      expect(result.balanceMinor).toBe(0);
      expect(mockTx.balanceHistory.create).not.toHaveBeenCalled();
    });

    it('records initial deposit in balance history when > 0', async () => {
      const now = new Date();
      mockTx.bankAccount.create.mockResolvedValue({
        id: 'acc-2',
        accountNumber: '1099887766',
        customerId: 'cust-1',
        accountType: AccountType.SAVINGS,
        status: AccountStatus.ACTIVE,
        currency: 'USD',
        balanceMinor: 50000n,
        availableBalanceMinor: 50000n,
        version: 1,
        createdAt: now,
        updatedAt: now,
      });

      const result = await accountService.createAccount({
        customerId: 'cust-1',
        accountType: 'SAVINGS',
        currency: 'USD',
        initialDepositDecimal: 500,
      });

      expect(result.balanceMinor).toBe(50000);
      expect(mockTx.balanceHistory.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            accountId: 'acc-2',
            amountMinor: 50000n,
            operation: 'INITIAL_DEPOSIT',
          }),
        })
      );
    });
  });

  describe('reserveFunds', () => {
    it('deducts availableBalanceMinor and creates an ACTIVE hold', async () => {
      mockRepo.findByIdWithLock.mockResolvedValue({
        id: 'acc-1',
        status: AccountStatus.ACTIVE,
        balanceMinor: 100000n,
        availableBalanceMinor: 100000n,
      } as never);
      mockTx.accountHold.findUnique.mockResolvedValue(null);
      mockTx.accountHold.create.mockResolvedValue({
        id: 'hold-1',
        accountId: 'acc-1',
        referenceId: 'tx-1',
        amountMinor: 25000n,
        status: HoldStatus.ACTIVE,
      });

      const result = await accountService.reserveFunds('acc-1', 25000, 'tx-1');

      expect(result.holdId).toBe('hold-1');
      expect(mockTx.bankAccount.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'acc-1' },
          data: expect.objectContaining({ availableBalanceMinor: 75000n }),
        })
      );
    });

    it('rejects when availableBalanceMinor is insufficient', async () => {
      mockRepo.findByIdWithLock.mockResolvedValue({
        id: 'acc-1',
        status: AccountStatus.ACTIVE,
        balanceMinor: 10000n,
        availableBalanceMinor: 5000n,
      } as never);
      mockTx.accountHold.findUnique.mockResolvedValue(null);

      await expect(accountService.reserveFunds('acc-1', 25000, 'tx-2')).rejects.toThrow(
        InsufficientFundsError
      );
    });
  });

  describe('releaseFunds (Saga Compensation)', () => {
    it('restores available balance and marks hold RELEASED', async () => {
      mockTx.accountHold.findUnique.mockResolvedValue({
        id: 'hold-1',
        accountId: 'acc-1',
        referenceId: 'tx-1',
        amountMinor: 25000n,
        status: HoldStatus.ACTIVE,
      });
      mockRepo.findByIdWithLock.mockResolvedValue({
        id: 'acc-1',
        availableBalanceMinor: 75000n,
      } as never);

      const res = await accountService.releaseFunds('tx-1');

      expect(res.status).toBe('RELEASED');
      expect(mockTx.bankAccount.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ availableBalanceMinor: 100000n }),
        })
      );
      expect(mockTx.accountHold.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { status: HoldStatus.RELEASED },
        })
      );
    });
  });

  describe('settleDebit & creditAccount', () => {
    it('settles debit hold and records TRANSFER_DEBIT balance history', async () => {
      mockTx.accountHold.findUnique.mockResolvedValue({
        id: 'hold-1',
        accountId: 'acc-1',
        referenceId: 'tx-1',
        amountMinor: 25000n,
        status: HoldStatus.ACTIVE,
      });
      mockRepo.findByIdWithLock.mockResolvedValue({
        id: 'acc-1',
        balanceMinor: 100000n,
      } as never);

      const res = await accountService.settleDebit('tx-1');

      expect(res.status).toBe('SETTLED');
      expect(res.newBalanceMinor).toBe(75000);
      expect(mockTx.balanceHistory.create).toHaveBeenCalled();
    });

    it('credits destination account idempotently', async () => {
      mockTx.balanceHistory.findFirst.mockResolvedValue(null);
      mockRepo.findByIdWithLock.mockResolvedValue({
        id: 'acc-dest',
        status: AccountStatus.ACTIVE,
        balanceMinor: 10000n,
        availableBalanceMinor: 10000n,
      } as never);

      const res = await accountService.creditAccount('acc-dest', 25000, 'tx-1');

      expect(res.status).toBe('CREDITED');
      expect(res.newBalanceMinor).toBe(35000);
    });
  });
});
