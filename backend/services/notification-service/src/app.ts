import express, { Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import client from 'prom-client';
import {
  createLogger,
  correlationMiddleware,
  requestLogger,
  errorHandler,
  NotFoundError,
} from '@banking/shared';
import { createNotificationRouter } from './routes/notification.routes.js';
import { prisma } from './config/database.js';

export const logger = createLogger({ serviceName: 'notification-service' });

client.collectDefaultMetrics({ prefix: 'banking_notification_' });

export const createApp = (): Express => {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  app.use(correlationMiddleware);
  app.use(requestLogger(logger));

  app.get('/metrics', async (_req, res) => {
    res.set('Content-Type', client.register.contentType);
    res.end(await client.register.metrics());
  });

  app.get('/health/live', (_req, res) => {
    res.status(200).json({ status: 'UP', timestamp: new Date().toISOString() });
  });

  app.get('/health/ready', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.status(200).json({ status: 'READY', database: 'CONNECTED' });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown database error';
      res.status(503).json({ status: 'DOWN', database: message });
    }
  });

  app.use('/v1/notifications', createNotificationRouter());

  app.use((_req, _res, next) => {
    next(new NotFoundError('API route not found'));
  });

  app.use(errorHandler);

  return app;
};
