import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default('3006').transform(Number),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.string().default('6379').transform(Number),
  REDIS_PASSWORD: z.string().optional(),
  MAX_SINGLE_TRANSFER_CENTS: z.string().default('2500000').transform(Number), // $25,000 default
  MAX_DAILY_TRANSFER_CENTS: z.string().default('5000000').transform(Number),  // $50,000 default
});

export const env = envSchema.parse(process.env);
