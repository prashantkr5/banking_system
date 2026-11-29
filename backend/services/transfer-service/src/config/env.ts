import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default('3004').transform(Number),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.string().default('6379').transform(Number),
  REDIS_PASSWORD: z.string().optional(),
  KAFKA_BROKERS: z.string().default('localhost:9092'),
  ACCOUNT_SERVICE_URL: z.string().default('http://localhost:3003'),
  LEDGER_SERVICE_URL: z.string().default('http://localhost:3005'),
  RISK_SERVICE_URL: z.string().default('http://localhost:3006'),
});

export const env = envSchema.parse(process.env);
