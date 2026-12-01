import { apiClient } from './api';
import type { ApiResponse, LedgerEntry, LedgerTransaction } from '../types/api.types';

export const ledgerService = {
  async getTransactionByTransferId(transferId: string): Promise<LedgerTransaction> {
    const res = await apiClient.get<ApiResponse<{ transaction: LedgerTransaction }>>(
      `/v1/ledger/transactions/${transferId}`
    );
    if (!res.data.data?.transaction) throw new Error('Ledger transaction not found');
    return res.data.data.transaction;
  },

  async getAccountEntries(accountId: string, page = 1, limit = 50): Promise<LedgerEntry[]> {
    const res = await apiClient.get<ApiResponse<{ entries: LedgerEntry[] }>>(
      `/v1/ledger/accounts/${accountId}/entries`,
      { params: { page, limit } }
    );
    return res.data.data?.entries ?? [];
  },
};
