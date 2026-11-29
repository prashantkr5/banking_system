import { createApp, logger } from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/database.js';
import { redis } from './config/redis.js';
import { OutboxProcessor } from './outbox/outbox.processor.js';

const app = createApp();
const outboxProcessor = new OutboxProcessor();

const server = app.listen(env.PORT, () => {
  logger.info(`Transfer Service running on port ${env.PORT} in ${env.NODE_ENV} mode`);
  // Start background outbox processor
  outboxProcessor.start(3000);
});

const gracefulShutdown = async (signal: string) => {
  logger.info(`Received ${signal}. Starting graceful shutdown...`);

  outboxProcessor.stop();

  server.close(async () => {
    logger.info('HTTP server closed.');

    try {
      await prisma.$disconnect();
      logger.info('Prisma database client disconnected.');

      redis.disconnect();
      logger.info('Redis connection closed.');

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
