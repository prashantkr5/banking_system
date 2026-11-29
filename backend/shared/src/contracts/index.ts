export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
    [key: string]: unknown;
  };
}

export interface PaginationParams {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export type Currency = 'USD' | 'EUR' | 'GBP' | 'INR';

export interface Money {
  amount: bigint | number; // Minor units (e.g. cents, paise)
  currency: Currency;
}

export interface AuthenticatedUser {
  userId: string;
  email: string;
  role: 'CUSTOMER' | 'ADMIN' | 'TELLER' | 'SUPPORT';
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      correlationId?: string;
    }
  }
}
