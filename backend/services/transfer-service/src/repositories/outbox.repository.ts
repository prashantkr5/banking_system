import { prisma } from '../config/database.js';
import { OutboxEvent, OutboxStatus, Prisma } from '../../generated/prisma/index.js';

export class OutboxRepository {
  async createEvent(
    tx: Prisma.TransactionClient | typeof prisma,
    aggregateId: string,
    eventType: string,
    topic: string,
    payload: unknown
  ): Promise<OutboxEvent> {
    return tx.outboxEvent.create({
      data: {
        aggregateId,
        eventType,
        topic,
        payload: payload as Prisma.InputJsonValue,
        status: OutboxStatus.PENDING,
      },
    });
  }

  async getPendingEvents(batchSize: number = 20): Promise<OutboxEvent[]> {
    return prisma.outboxEvent.findMany({
      where: {
        status: OutboxStatus.PENDING,
        retryCount: { lt: 5 },
      },
      orderBy: { createdAt: 'asc' },
      take: batchSize,
    });
  }

  async markPublished(id: string): Promise<void> {
    await prisma.outboxEvent.update({
      where: { id },
      data: {
        status: OutboxStatus.PUBLISHED,
        publishedAt: new Date(),
      },
    });
  }

  async markFailed(id: string, error: string): Promise<void> {
    await prisma.outboxEvent.update({
      where: { id },
      data: {
        status: OutboxStatus.FAILED,
        error,
        retryCount: { increment: 1 },
      },
    });
  }
}
