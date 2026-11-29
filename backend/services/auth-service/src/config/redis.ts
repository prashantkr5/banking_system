import Redis from 'ioredis';
import { env } from './env.js';

export const redis = new Redis({
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  password: env.REDIS_PASSWORD || undefined,
  lazyConnect: true,
  maxRetriesPerRequest: 3,
});

redis.on('error', (err) => {
  // Silent in local testing if redis is unavailable
  if (process.env.NODE_ENV !== 'test') {
    console.warn(`[Redis Auth Warning]: ${err.message}`);
  }
});
