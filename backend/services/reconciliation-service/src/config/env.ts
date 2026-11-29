import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default('3008').transform(Number),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  KAFKA_BROKERS: z.string().default('localhost:9092'),
  KAFKA_GROUP_ID: z.string().default('banking-reconciliation-group'),
  LEDGER_SERVICE_URL: z.string().default('http://localhost:3005'),
});

export const env = envSchema.parse(process.env);
