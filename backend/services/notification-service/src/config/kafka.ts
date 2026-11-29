import { Kafka, Consumer } from 'kafkajs';
import { env } from './env.js';

export const kafka = new Kafka({
  clientId: 'notification-service',
  brokers: env.KAFKA_BROKERS.split(','),
  retry: {
    initialRetryTime: 300,
    retries: 5,
  },
});

export const createKafkaConsumer = (groupId: string = env.KAFKA_GROUP_ID): Consumer => {
  return kafka.consumer({ groupId });
};
