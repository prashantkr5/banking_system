import { Kafka, Producer } from 'kafkajs';
import { env } from './env.js';

const kafka = new Kafka({
  clientId: 'transfer-service',
  brokers: env.KAFKA_BROKERS.split(','),
  retry: {
    initialRetryTime: 300,
    retries: 5,
  },
});

let producer: Producer | null = null;

export const getKafkaProducer = async (): Promise<Producer | null> => {
  if (process.env.NODE_ENV === 'test') {
    return null;
  }

  if (!producer) {
    producer = kafka.producer();
    try {
      await producer.connect();
    } catch (err) {
      console.warn(`[Kafka Warning - Transfer Service]: ${err instanceof Error ? err.message : String(err)}`);
      return null;
    }
  }

  return producer;
};
