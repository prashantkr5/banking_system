import { z } from 'zod';

export const createCustomerSchema = z.object({
  body: z.object({
    firstName: z.string().min(1, 'First name is required').trim(),
    lastName: z.string().min(1, 'Last name is required').trim(),
    dateOfBirth: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
    phoneNumber: z.string().min(7, 'Valid phone number required').trim(),
    street: z.string().min(1, 'Street is required').trim(),
    city: z.string().min(1, 'City is required').trim(),
    state: z.string().optional(),
    postalCode: z.string().min(2, 'Valid postal code is required').trim(),
    country: z.string().length(2, 'Country must be a 2-letter ISO code (e.g. US, IN, GB)'),
    taxId: z.string().optional(),
  }),
});

export const updateCustomerSchema = z.object({
  body: z.object({
    firstName: z.string().min(1).optional(),
    lastName: z.string().min(1).optional(),
    phoneNumber: z.string().min(7).optional(),
    street: z.string().min(1).optional(),
    city: z.string().min(1).optional(),
    state: z.string().optional(),
    postalCode: z.string().min(2).optional(),
    country: z.string().length(2).optional(),
  }),
  params: z.object({
    id: z.string().uuid('Invalid customer ID format'),
  }),
});

export const updateKycSchema = z.object({
  body: z.object({
    status: z.enum(['PENDING', 'IN_REVIEW', 'VERIFIED', 'REJECTED']),
    notes: z.string().optional(),
  }),
  params: z.object({
    id: z.string().uuid('Invalid customer ID format'),
  }),
});
