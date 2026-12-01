import { v4 as uuidv4 } from 'uuid';
import { apiClient } from './api';
import type {
  ApiResponse,
  InitiateTransferPayload,
  PaginationMeta,
  Transfer,
} from '../types/api.types';

export interface TransferHistoryResult {
  transfers: Transfer[];
  meta: PaginationMeta;
}

export const transferService = {
  async initiateTransfer(payload: InitiateTransferPayload, idempotencyKey?: string): Promise<Transfer> {
    const key = idempotencyKey ?? uuidv4();
    const res = await apiClient.post<ApiResponse<{ transfer: Transfer }>>('/v1/transfers', payload, {
      headers: {
        'x-idempotency-key': key,
      },
    });
    if (!res.data.data?.transfer) throw new Error('Transfer response missing payload');
    return res.data.data.transfer;
  },

  async getHistory(page = 1, limit = 20): Promise<TransferHistoryResult> {
    const res = await apiClient.get<ApiResponse<{ transfers: Transfer[] }>>('/v1/transfers/history', {
      params: { page, limit },
    });
    return {
      transfers: res.data.data?.transfers ?? [],
      meta: res.data.meta ?? { page, limit, total: 0, totalPages: 1 },
    };
  },

  async getTransferById(id: string): Promise<Transfer> {
    const res = await apiClient.get<ApiResponse<{ transfer: Transfer }>>(`/v1/transfers/${id}`);
    if (!res.data.data?.transfer) throw new Error('Transfer not found');
    return res.data.data.transfer;
  },
};
