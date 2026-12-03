import { TransferService } from '../../src/services/transfer.service.js';
import { TransferRepository } from '../../src/repositories/transfer.repository.js';
import { TransferSagaOrchestrator } from '../../src/saga/transfer.saga.js';
import { prisma } from '../../src/config/database.js';
import { redis } from '../../src/config/redis.js';
import { BadRequestError } from '@banking/shared';
import { TransferStatus } from '../../generated/prisma/index.js';

describe('TransferService Unit Tests', () => {
  let mockRepo: jest.Mocked<TransferRepository>;
  let mockSaga: jest.Mocked<TransferSagaOrchestrator>;
  let transferService: TransferService;

  beforeEach(() => {
    mockRepo = {
      create: jest.fn(),
      findById: jest.fn(),
      listTransfers: jest.fn(),
      updateStatus: jest.fn(),
      recordSagaStep: jest.fn(),
    } as unknown as jest.Mocked<TransferRepository>;

    mockSaga = {
      execute: jest.fn(),
    } as unknown as jest.Mocked<TransferSagaOrchestrator>;

    transferService = new TransferService(mockRepo, mockSaga);
  });

  it('converts decimal amount to minor units, invokes Saga, and caches idempotency response', async () => {
    const now = new Date();
    mockRepo.create.mockResolvedValue({
      id: 'tx-uuid-1',
      idempotencyKey: 'idem-key-123456',
      sourceAccountId: 'acc-src',
      destinationAccountId: 'acc-dst',
      amountMinor: 12550n,
      currency: 'USD',
      customerId: 'user-1',
      status: TransferStatus.PENDING,
      failureReason: null,
      description: 'Rent',
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    });

    mockSaga.execute.mockResolvedValue({
      id: 'tx-uuid-1',
      idempotencyKey: 'idem-key-123456',
      sourceAccountId: 'acc-src',
      destinationAccountId: 'acc-dst',
      amountMinor: 12550n,
      currency: 'USD',
      customerId: 'user-1',
      status: TransferStatus.COMPLETED,
      failureReason: null,
      description: 'Rent',
      completedAt: now,
      createdAt: now,
      updatedAt: now,
      steps: [],
    });

    const result = await transferService.initiateTransfer({
      idempotencyKey: 'idem-key-123456',
      sourceAccountId: 'acc-src',
      destinationAccountId: 'acc-dst',
      amountDecimal: 125.5,
      currency: 'USD',
      customerId: 'user-1',
      description: 'Rent',
    });

    expect(result.amountMinor).toBe(12550);
    expect(result.status).toBe(TransferStatus.COMPLETED);
    expect(mockSaga.execute).toHaveBeenCalledWith(
      expect.objectContaining({
        transferId: 'tx-uuid-1',
        amountMinor: 12550,
      })
    );
    expect(prisma.idempotencyRecord.update).toHaveBeenCalled();
    expect(redis.set).toHaveBeenCalled();
  });

  it('rejects non-positive transfer amounts before creating records', async () => {
    await expect(
      transferService.initiateTransfer({
        idempotencyKey: 'idem-key-zero',
        sourceAccountId: 'acc-src',
        destinationAccountId: 'acc-dst',
        amountDecimal: 0,
        currency: 'USD',
        customerId: 'user-1',
      })
    ).rejects.toThrow(BadRequestError);

    expect(mockRepo.create).not.toHaveBeenCalled();
  });
});
