import { z } from 'zod';

export const recordTransactionSchema = z.object({
  body: z.object({
    transferId: z.string().uuid('Invalid transferId format'),
    sourceAccountId: z.string().uuid('Invalid sourceAccountId format'),
    destinationAccountId: z.string().uuid('Invalid destinationAccountId format'),
    amountMinor: z.number().int().positive('amountMinor must be a positive integer'),
    currency: z.enum(['USD', 'EUR', 'GBP', 'INR']).default('USD'),
    description: z.string().optional(),
  }),
});
