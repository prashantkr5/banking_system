import { Request, Response, NextFunction } from 'express';
import { IdempotencyConflictError, BadRequestError } from '@banking/shared';
import { prisma } from '../config/database.js';
import { redis } from '../config/redis.js';

export const checkIdempotency = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const idempotencyKey = (req.headers['x-idempotency-key'] as string)?.trim();
  if (!idempotencyKey) {
    return next(new BadRequestError('Missing mandatory x-idempotency-key header'));
  }

  const cacheKey = `idempotency:${idempotencyKey}`;

  try {
    // 1. Check in Redis cache first
    const cached = await redis.get(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed.status === 'PROCESSING') {
        return next(new IdempotencyConflictError());
      }
      res.status(parsed.statusCode || 200).json(parsed.data);
      return;
    }

    // 2. Check in database
    const dbRecord = await prisma.idempotencyRecord.findUnique({
      where: { key: idempotencyKey },
    });

    if (dbRecord) {
      if (!dbRecord.responseStatus) {
        return next(new IdempotencyConflictError());
      }
      res.status(dbRecord.responseStatus).json(dbRecord.responseBody);
      return;
    }

    // 3. Acquire temporary lock for this key (expires in 60s)
    await redis.set(cacheKey, JSON.stringify({ status: 'PROCESSING' }), 'EX', 60);

    // Save in DB as processing
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 1);

    await prisma.idempotencyRecord.create({
      data: {
        key: idempotencyKey,
        customerId: req.user?.userId || 'anonymous',
        requestHash: JSON.stringify(req.body),
        expiresAt,
      },
    });

    next();
  } catch (err) {
    next(err);
  }
};
