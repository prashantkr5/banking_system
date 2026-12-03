import { OutboxRepository } from '../repositories/outbox.repository.js';
import { getKafkaProducer } from '../config/kafka.js';
import { v4 as uuidv4 } from 'uuid';

export class OutboxProcessor {
  private readonly outboxRepo = new OutboxRepository();
  private isRunning = false;
  private timer: NodeJS.Timeout | null = null;

  start(intervalMs: number = 3000): void {
    if (this.isRunning) return;
    this.isRunning = true;

    this.timer = setInterval(async () => {
      // A background poll must never crash the HTTP server (e.g. DB briefly unavailable).
      try {
        await this.processPendingEvents();
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(`[Outbox Processor Error]: ${message}`);
      }
    }, intervalMs);
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.isRunning = false;
  }

  async processPendingEvents(): Promise<void> {
    const events = await this.outboxRepo.getPendingEvents(25);
    if (!events.length) return;

    const producer = await getKafkaProducer();
    if (!producer) {
      // Kafka unavailable, events safely remain pending in outbox table
      return;
    }

    for (const event of events) {
      try {
        await producer.send({
          topic: event.topic,
          messages: [
            {
              key: event.aggregateId,
              value: JSON.stringify({
                eventId: event.id,
                eventType: event.eventType,
                topic: event.topic,
                timestamp: event.createdAt.toISOString(),
                payload: event.payload,
              }),
            },
          ],
        });

        await this.outboxRepo.markPublished(event.id);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        await this.outboxRepo.markFailed(event.id, message);
      }
    }
  }
}
