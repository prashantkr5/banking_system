import { Currency } from '../contracts/index.js';

export const KAFKA_TOPICS = {
  TRANSFER_INITIATED: 'transfer.initiated',
  TRANSFER_COMPLETED: 'transfer.completed',
  TRANSFER_FAILED: 'transfer.failed',
  ACCOUNT_CREATED: 'account.created',
  ACCOUNT_UPDATED: 'account.updated',
  LEDGER_ENTRY_CREATED: 'ledger.entry.created',
  NOTIFICATION_REQUESTED: 'notification.requested',
} as const;

export type KafkaTopic = typeof KAFKA_TOPICS[keyof typeof KAFKA_TOPICS];

export interface EventEnvelope<T = unknown> {
  eventId: string;
  eventType: string;
  topic: KafkaTopic;
  timestamp: string;
  correlationId: string;
  version: string;
  producer: string;
  payload: T;
}

export interface TransferInitiatedPayload {
  transferId: string;
  idempotencyKey: string;
  sourceAccountId: string;
  destinationAccountId: string;
  amountMinor: number;
  currency: Currency;
  customerId: string;
  description?: string;
}

export interface TransferCompletedPayload {
  transferId: string;
  sourceAccountId: string;
  destinationAccountId: string;
  amountMinor: number;
  currency: Currency;
  completedAt: string;
}

export interface TransferFailedPayload {
  transferId: string;
  sourceAccountId: string;
  destinationAccountId: string;
  amountMinor: number;
  currency: Currency;
  failureReason: string;
  failedAt: string;
}

export interface AccountCreatedPayload {
  accountId: string;
  customerId: string;
  accountNumber: string;
  accountType: 'SAVINGS' | 'CHECKING' | 'BUSINESS';
  currency: Currency;
  initialDepositMinor: number;
  createdAt: string;
}

export interface LedgerEntryCreatedPayload {
  entryId: string;
  transactionId: string;
  accountId: string;
  entryType: 'DEBIT' | 'CREDIT';
  amountMinor: number;
  currency: Currency;
  runningBalanceMinor: number;
  createdAt: string;
}

export interface NotificationRequestedPayload {
  notificationId: string;
  recipientEmail: string;
  recipientPhone?: string;
  type: 'TRANSFER_SUCCESS' | 'TRANSFER_FAILED' | 'ACCOUNT_CREATED' | 'SECURITY_ALERT';
  subject: string;
  message: string;
  metadata?: Record<string, unknown>;
}
