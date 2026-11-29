import { z } from 'zod';

export const evaluateRiskSchema = z.object({
  body: z.object({
    accountId: z.string().uuid('Invalid accountId format'),
    customerId: z.string().min(1, 'customerId is required'),
    amountMinor: z.number().int().positive('amountMinor must be a positive integer'),
    currency: z.enum(['USD', 'EUR', 'GBP', 'INR']).default('USD'),
  }),
});

export const createRiskRuleSchema = z.object({
  body: z.object({
    code: z.string().min(3).toUpperCase().trim(),
    name: z.string().min(1).trim(),
    description: z.string().optional(),
    thresholdValue: z.number().int().positive(),
    isEnabled: z.boolean().default(true),
  }),
});
