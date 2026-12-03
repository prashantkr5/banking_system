import {
  BadRequestError,
  NotFoundError,
  MoneyUtil,
  Currency,
} from '@banking/shared';
import { TransferRepository } from '../repositories/transfer.repository.js';
import { TransferSagaOrchestrator } from '../saga/transfer.saga.js';
import { prisma } from '../config/database.js';
import { redis } from '../config/redis.js';
import { TransferStatus } from '../../generated/prisma/index.js';

export interface InitiateTransferDto {
  idempotencyKey: string;
  sourceAccountId: string;
  destinationAccountId: string;
  amountDecimal: number;
  currency: Currency;
  customerId: string;
  description?: string;
}

export class TransferService {
  constructor(
    private readonly transferRepo: TransferRepository = new TransferRepository(),
    private readonly sagaOrchestrator: TransferSagaOrchestrator = new TransferSagaOrchestrator()
  ) {}

  async initiateTransfer(dto: InitiateTransferDto) {
    const amountMinor = MoneyUtil.toMinorUnits(dto.amountDecimal);
    MoneyUtil.validatePositive(amountMinor);

    // Create the transfer record in PENDING state
    const transfer = await this.transferRepo.create({
      idempotencyKey: dto.idempotencyKey,
      sourceAccountId: dto.sourceAccountId,
      destinationAccountId: dto.destinationAccountId,
      amountMinor: BigInt(amountMinor),
      currency: dto.currency,
      customerId: dto.customerId,
      description: dto.description,
      status: TransferStatus.PENDING,
    });

    // Execute the Distributed Saga
    const completed = await this.sagaOrchestrator.execute({
      transferId: transfer.id,
      idempotencyKey: dto.idempotencyKey,
      sourceAccountId: dto.sourceAccountId,
      destinationAccountId: dto.destinationAccountId,
      amountMinor,
      currency: dto.currency,
      customerId: dto.customerId,
      description: dto.description,
    });

    const result = this.serializeTransfer(completed);

    // Cache completed response for Idempotency
    try {
      await prisma.idempotencyRecord.update({
        where: { key: dto.idempotencyKey },
        data: {
          responseStatus: 200,
          responseBody: { success: true, data: { transfer: result } },
        },
      });

      await redis.set(
        `idempotency:${dto.idempotencyKey}`,
        JSON.stringify({ statusCode: 200, data: { success: true, data: { transfer: result } } }),
        'EX',
        86400 // 24 hours
      );
    } catch {
      // Non-blocking
    }

    return result;
  }

  async getTransferById(id: string) {
    const transfer = await this.transferRepo.findById(id);
    if (!transfer) {
      throw new NotFoundError(`Transfer with id ${id} not found`);
    }
    return this.serializeTransfer(transfer);
  }

  async getTransferHistory(customerId: string, page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;
    const { transfers, total } = await this.transferRepo.listTransfers(customerId, skip, limit);

    return {
      transfers: transfers.map((t) => this.serializeTransfer(t)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  private serializeTransfer(transfer: {
    id: string;
    idempotencyKey: string;
    sourceAccountId: string;
    destinationAccountId: string;
    amountMinor: bigint;
    currency: string;
    customerId: string;
    status: string;
    failureReason: string | null;
    description: string | null;
    completedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    steps?: unknown[];
  }) {
    return {
      id: transfer.id,
      idempotencyKey: transfer.idempotencyKey,
      sourceAccountId: transfer.sourceAccountId,
      destinationAccountId: transfer.destinationAccountId,
      amountMinor: Number(transfer.amountMinor),
      amountFormatted: MoneyUtil.format(transfer.amountMinor, transfer.currency as Currency),
      currency: transfer.currency,
      customerId: transfer.customerId,
      status: transfer.status,
      failureReason: transfer.failureReason,
      description: transfer.description,
      completedAt: transfer.completedAt,
      createdAt: transfer.createdAt,
      steps: transfer.steps,
    };
  }
}
