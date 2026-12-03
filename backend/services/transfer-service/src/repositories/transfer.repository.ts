import { prisma } from '../config/database.js';
import { Transfer, TransferStatus, SagaStep, SagaStepStatus, Prisma } from '../../generated/prisma/index.js';

export class TransferRepository {
  async findById(id: string): Promise<(Transfer & { steps: SagaStep[] }) | null> {
    return prisma.transfer.findUnique({
      where: { id },
      include: { steps: { orderBy: { createdAt: 'asc' } } },
    });
  }

  async findByIdempotencyKey(idempotencyKey: string): Promise<Transfer | null> {
    return prisma.transfer.findUnique({
      where: { idempotencyKey },
    });
  }

  async create(data: Prisma.TransferCreateInput): Promise<Transfer> {
    return prisma.transfer.create({
      data,
    });
  }

  async updateStatus(
    id: string,
    status: TransferStatus,
    failureReason?: string
  ): Promise<Transfer> {
    return prisma.transfer.update({
      where: { id },
      data: {
        status,
        failureReason,
        completedAt: status === TransferStatus.COMPLETED ? new Date() : undefined,
      },
    });
  }

  async recordSagaStep(
    transferId: string,
    stepName: string,
    status: SagaStepStatus,
    payload?: unknown,
    response?: unknown
  ): Promise<SagaStep> {
    return prisma.sagaStep.create({
      data: {
        transferId,
        stepName,
        status,
        payload: payload as Prisma.InputJsonValue,
        response: response as Prisma.InputJsonValue,
      },
    });
  }

  async listTransfers(customerId: string, skip: number = 0, take: number = 20) {
    const [transfers, total] = await Promise.all([
      prisma.transfer.findMany({
        where: { customerId },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      prisma.transfer.count({ where: { customerId } }),
    ]);

    return { transfers, total };
  }
}
