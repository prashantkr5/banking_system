import { Consumer, EachMessagePayload } from 'kafkajs';
import { createKafkaConsumer } from '../config/kafka.js';
import { NotificationRepository } from '../repositories/notification.repository.js';
import { KAFKA_TOPICS, MoneyUtil, Currency } from '@banking/shared';
import { NotificationType, DeliveryStatus } from '../../generated/prisma/index.js';

export class NotificationConsumer {
  private consumer: Consumer | null = null;
  private readonly notificationRepo = new NotificationRepository();

  async start(): Promise<void> {
    if (process.env.NODE_ENV === 'test') return;

    try {
      this.consumer = createKafkaConsumer();
      await this.consumer.connect();

      await this.consumer.subscribe({
        topics: [
          KAFKA_TOPICS.TRANSFER_COMPLETED,
          KAFKA_TOPICS.TRANSFER_FAILED,
          KAFKA_TOPICS.ACCOUNT_CREATED,
          KAFKA_TOPICS.NOTIFICATION_REQUESTED,
        ],
        fromBeginning: false,
      });

      await this.consumer.run({
        eachMessage: async (payload: EachMessagePayload) => {
          await this.handleMessage(payload);
        },
      });

      console.info('[Notification Service] Kafka consumer connected and listening to topics');
    } catch (err) {
      console.warn(`[Notification Consumer Error]: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  async stop(): Promise<void> {
    if (this.consumer) {
      await this.consumer.disconnect();
    }
  }

  private async handleMessage({ topic, message }: EachMessagePayload): Promise<void> {
    if (!message.value) return;

    let parsed: any;
    try {
      parsed = JSON.parse(message.value.toString());
    } catch {
      console.error('[Notification Consumer] Unparseable message JSON');
      return;
    }

    const eventId = parsed.eventId || message.key?.toString() || `${topic}-${message.offset}`;

    // 1. Idempotency Check: check if event was already delivered
    const existing = await this.notificationRepo.findByEventId(eventId);
    if (existing) {
      return; // Deduplicated!
    }

    try {
      switch (topic) {
        case KAFKA_TOPICS.TRANSFER_COMPLETED: {
          const payload = parsed.payload;
          const formatted = MoneyUtil.format(payload.amountMinor, payload.currency as Currency);

          await this.notificationRepo.createLog(
            eventId,
            payload.sourceAccountId,
            NotificationType.TRANSFER_SUCCESS,
            'Transfer Successful',
            `Your transfer of ${formatted} to account ${payload.destinationAccountId} has completed successfully. Reference ID: ${payload.transferId}.`,
            DeliveryStatus.SENT,
            payload
          );
          break;
        }

        case KAFKA_TOPICS.TRANSFER_FAILED: {
          const payload = parsed.payload;
          const formatted = MoneyUtil.format(payload.amountMinor, payload.currency as Currency);

          await this.notificationRepo.createLog(
            eventId,
            payload.sourceAccountId,
            NotificationType.TRANSFER_FAILED,
            'Transfer Failed',
            `Your transfer of ${formatted} could not be processed. Reason: ${payload.failureReason || 'Verification check failed'}. No funds were deducted.`,
            DeliveryStatus.SENT,
            payload
          );
          break;
        }

        case KAFKA_TOPICS.ACCOUNT_CREATED: {
          const payload = parsed.payload;

          await this.notificationRepo.createLog(
            eventId,
            payload.customerId,
            NotificationType.ACCOUNT_CREATED,
            'Welcome to Digital Banking - Account Opened',
            `Your new ${payload.accountType} account (${payload.accountNumber}) has been created and is active.`,
            DeliveryStatus.SENT,
            payload
          );
          break;
        }

        case KAFKA_TOPICS.NOTIFICATION_REQUESTED: {
          const payload = parsed.payload;

          await this.notificationRepo.createLog(
            eventId,
            payload.recipientEmail,
            NotificationType.SECURITY_ALERT,
            payload.subject || 'Security Notification',
            payload.message,
            DeliveryStatus.SENT,
            payload.metadata
          );
          break;
        }
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      // Route to Dead Letter Queue (DLQ)
      await this.notificationRepo.writeToDLQ(topic, parsed, errorMessage, eventId);
    }
  }
}
