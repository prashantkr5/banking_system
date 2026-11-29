import { z } from 'zod';

export const initiateTransferSchema = z.object({
  body: z.object({
    sourceAccountId: z.string().uuid('Invalid sourceAccountId format'),
    destinationAccountId: z.string().uuid('Invalid destinationAccountId format'),
    amount: z.number().positive('Transfer amount must be strictly greater than 0'),
    currency: z.enum(['USD', 'EUR', 'GBP', 'INR']).default('USD'),
    description: z.string().max(255).optional(),
  }).refine((data) => data.sourceAccountId !== data.destinationAccountId, {
    message: 'Source and destination accounts must be distinct',
    path: ['destinationAccountId'],
  }),
  headers: z.object({
    'x-idempotency-key': z.string().min(8, 'x-idempotency-key header is required and must be at least 8 characters'),
  }),
});

export const getTransferHistorySchema = z.object({
  query: z.object({
    page: z.string().optional().transform((val) => (val ? Number(val) : 1)),
    limit: z.string().optional().transform((val) => (val ? Number(val) : 20)),
    accountId: z.string().uuid().optional(),
  }),
});
