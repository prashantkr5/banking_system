import { prisma } from '../config/database.js';
import { NotificationLog, FailedNotificationDLQ, NotificationType, DeliveryStatus, Prisma } from '../../generated/prisma/index.js';

export class NotificationRepository {
  async findByEventId(eventId: string): Promise<NotificationLog | null> {
    return prisma.notificationLog.findUnique({
      where: { eventId },
    });
  }

  async createLog(
    eventId: string,
    recipient: string,
    type: NotificationType,
    subject: string,
    content: string,
    status: DeliveryStatus = DeliveryStatus.SENT,
    metadata?: unknown
  ): Promise<NotificationLog> {
    return prisma.notificationLog.create({
      data: {
        eventId,
        recipient,
        type,
        subject,
        content,
        status,
        metadata: metadata as Prisma.InputJsonValue,
      },
    });
  }

  async writeToDLQ(
    topic: string,
    payload: unknown,
    errorMessage: string,
    eventId?: string
  ): Promise<FailedNotificationDLQ> {
    return prisma.failedNotificationDLQ.create({
      data: {
        topic,
        eventId,
        payload: payload as Prisma.InputJsonValue,
        errorMessage,
      },
    });
  }

  async listNotifications(recipient: string, skip: number = 0, take: number = 20) {
    const [notifications, total] = await Promise.all([
      prisma.notificationLog.findMany({
        where: { recipient },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      prisma.notificationLog.count({ where: { recipient } }),
    ]);

    return { notifications, total };
  }

  async listDLQ(take: number = 50) {
    return prisma.failedNotificationDLQ.findMany({
      orderBy: { createdAt: 'desc' },
      take,
    });
  }
}
