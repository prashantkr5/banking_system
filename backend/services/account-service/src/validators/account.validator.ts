import { z } from 'zod';

export const createAccountSchema = z.object({
  body: z.object({
    customerId: z.string().uuid('Invalid customerId format'),
    accountType: z.enum(['SAVINGS', 'CHECKING', 'BUSINESS']).default('CHECKING'),
    currency: z.enum(['USD', 'EUR', 'GBP', 'INR']).default('USD'),
    initialDeposit: z.number().min(0, 'Initial deposit cannot be negative').default(0),
  }),
});

export const depositWithdrawSchema = z.object({
  body: z.object({
    amount: z.number().positive('Amount must be strictly greater than 0'),
    description: z.string().optional(),
    referenceId: z.string().optional(),
  }),
  params: z.object({
    id: z.string().uuid('Invalid account ID format'),
  }),
});

export const reserveFundsSchema = z.object({
  body: z.object({
    amountMinor: z.number().int().positive('amountMinor must be a positive integer'),
    referenceId: z.string().min(1, 'referenceId is required'),
    reason: z.string().optional(),
  }),
  params: z.object({
    id: z.string().uuid('Invalid account ID format'),
  }),
});

export const settleReleaseFundsSchema = z.object({
  body: z.object({
    referenceId: z.string().min(1, 'referenceId is required'),
  }),
});

export const creditAccountSchema = z.object({
  body: z.object({
    amountMinor: z.number().int().positive('amountMinor must be a positive integer'),
    referenceId: z.string().min(1, 'referenceId is required'),
    operation: z.string().default('TRANSFER_CREDIT'),
  }),
  params: z.object({
    id: z.string().uuid('Invalid account ID format'),
  }),
});
