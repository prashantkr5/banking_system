import { apiClient } from './api';
import type {
  ApiResponse,
  BalanceHistoryItem,
  BankAccount,
  CreateAccountPayload,
} from '../types/api.types';

export const accountService = {
  async createAccount(payload: CreateAccountPayload): Promise<BankAccount> {
    const res = await apiClient.post<ApiResponse<{ account: BankAccount }>>('/v1/accounts', payload);
    if (!res.data.data?.account) throw new Error('Failed to create account');
    return res.data.data.account;
  },

  async getAccountById(id: string): Promise<BankAccount> {
    const res = await apiClient.get<ApiResponse<{ account: BankAccount }>>(`/v1/accounts/${id}`);
    if (!res.data.data?.account) throw new Error('Account not found');
    return res.data.data.account;
  },

  async getAccountsByCustomer(customerId: string): Promise<BankAccount[]> {
    const res = await apiClient.get<ApiResponse<{ accounts: BankAccount[] }>>(
      `/v1/accounts/customer/${customerId}`
    );
    return res.data.data?.accounts ?? [];
  },

  async getAccountHistory(id: string): Promise<BalanceHistoryItem[]> {
    const res = await apiClient.get<ApiResponse<{ history: BalanceHistoryItem[] }>>(
      `/v1/accounts/${id}/history`
    );
    return res.data.data?.history ?? [];
  },
};
