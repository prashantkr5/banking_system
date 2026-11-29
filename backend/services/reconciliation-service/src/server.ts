import express from 'express';
import client from 'prom-client';
import { env } from './config/env.js';
import { ReconciliationConsumer } from './consumers/reconciliation.consumer.js';

const app = express();
const consumer = new ReconciliationConsumer();

client.collectDefaultMetrics({ prefix: 'banking_reconciliation_' });

app.use(express.json());

app.get('/metrics', async (_req, res) => {
  res.set('Content-Type', client.register.contentType);
  res.end(await client.register.metrics());
});

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'UP', service: 'reconciliation-service' });
});

app.get('/reports', (_req, res) => {
  res.status(200).json({ success: true, reports: consumer.getRecentReports() });
});

const server = app.listen(env.PORT, () => {
  console.info(`Reconciliation Service running on port ${env.PORT}`);
  consumer.start();
});

process.on('SIGTERM', async () => {
  await consumer.stop();
  server.close(() => process.exit(0));
});

process.on('SIGINT', async () => {
  await consumer.stop();
  server.close(() => process.exit(0));
});
