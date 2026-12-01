export type UserRole = 'CUSTOMER' | 'ADMIN' | 'TELLER' | 'SUPPORT';
export type KycStatus = 'PENDING' | 'IN_REVIEW' | 'VERIFIED' | 'REJECTED';
export type AccountType = 'SAVINGS' | 'CHECKING' | 'BUSINESS';
export type AccountStatus = 'ACTIVE' | 'LOCKED' | 'FROZEN' | 'CLOSED';
export type Currency = 'USD' | 'EUR' | 'GBP' | 'INR';
export type TransferStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'COMPENSATED';
export type SagaStepStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'COMPENSATED';
export type EntryType = 'DEBIT' | 'CREDIT';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  meta?: PaginationMeta;
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
}

export interface User {
  id: string;
  email: string;
  role: UserRole;
  isActive?: boolean;
  isEmailVerified?: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
}

export interface AuthResult {
  user: User;
  tokens: AuthTokens;
}

export interface Customer {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  phoneNumber: string;
  street: string;
  city: string;
  state?: string | null;
  postalCode: string;
  country: string;
  taxId?: string | null;
  kycStatus: KycStatus;
  kycNotes?: string | null;
  verifiedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCustomerPayload {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  phoneNumber: string;
  street: string;
  city: string;
  state?: string;
  postalCode: string;
  country: string;
  taxId?: string;
}

export interface BankAccount {
  id: string;
  accountNumber: string;
  customerId: string;
  accountType: AccountType;
  status: AccountStatus;
  currency: Currency;
  balanceMinor: number;
  balanceFormatted: string;
  availableBalanceMinor: number;
  availableBalanceFormatted: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAccountPayload {
  customerId: string;
  accountType: AccountType;
  currency: Currency;
  initialDeposit: number;
}

export interface BalanceHistoryItem {
  id: string;
  accountId: string;
  amountMinor: number;
  amountFormatted: string;
  previousBalanceMinor: number;
  newBalanceMinor: number;
  operation: string;
  referenceId?: string | null;
  createdAt: string;
}

export interface SagaStep {
  id: string;
  transferId: string;
  stepName: string;
  status: SagaStepStatus;
  payload?: unknown;
  response?: unknown;
  errorMessage?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Transfer {
  id: string;
  idempotencyKey: string;
  sourceAccountId: string;
  destinationAccountId: string;
  amountMinor: number;
  amountFormatted: string;
  currency: Currency;
  customerId: string;
  status: TransferStatus;
  failureReason?: string | null;
  description?: string | null;
  completedAt?: string | null;
  createdAt: string;
  steps?: SagaStep[];
}

export interface InitiateTransferPayload {
  sourceAccountId: string;
  destinationAccountId: string;
  amount: number;
  currency: Currency;
  description?: string;
}

export interface LedgerEntry {
  id: string;
  transactionId: string;
  accountId: string;
  entryType: EntryType;
  amountMinor: number;
  amountFormatted: string;
  currency: Currency;
  createdAt: string;
}

export interface LedgerTransaction {
  id: string;
  transferId: string;
  description?: string | null;
  currency: Currency;
  entries: LedgerEntry[];
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  eventId: string;
  eventType: string;
  recipientId: string;
  channel: string;
  subject: string;
  body: string;
  status: 'PENDING' | 'SENT' | 'FAILED';
  sentAt?: string | null;
  createdAt: string;
}
