import { apiClient } from './api';
import type { ApiResponse, NotificationItem, PaginationMeta } from '../types/api.types';

export interface NotificationListResult {
  notifications: NotificationItem[];
  meta: PaginationMeta;
}

export const notificationService = {
  async getNotifications(page = 1, limit = 20): Promise<NotificationListResult> {
    const res = await apiClient.get<ApiResponse<{ notifications: NotificationItem[] }>>(
      '/v1/notifications',
      { params: { page, limit } }
    );
    return {
      notifications: res.data.data?.notifications ?? [],
      meta: res.data.meta ?? { page, limit, total: 0, totalPages: 1 },
    };
  },
};
