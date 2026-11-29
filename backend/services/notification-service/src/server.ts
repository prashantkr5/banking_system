import { createApp, logger } from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/database.js';
import { NotificationConsumer } from './consumers/notification.consumer.js';

const app = createApp();
const consumer = new NotificationConsumer();

const server = app.listen(env.PORT, () => {
  logger.info(`Notification Service running on port ${env.PORT} in ${env.NODE_ENV} mode`);
  // Start Kafka consumer in background
  consumer.start();
});

const gracefulShutdown = async (signal: string) => {
  logger.info(`Received ${signal}. Starting graceful shutdown...`);

  await consumer.stop();

  server.close(async () => {
    logger.info('HTTP server closed.');

    try {
      await prisma.$disconnect();
      logger.info('Prisma database client disconnected.');
      process.exit(0);
    } catch (error) {
      logger.error('Error during shutdown:', error);
      process.exit(1);
    }
  });

  setTimeout(() => {
    logger.error('Forced shutdown after timeout.');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
