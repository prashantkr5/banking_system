import { useQuery } from '@tanstack/react-query';
import { notificationService } from '../services/notification.service';

export function useNotifications(page = 1, limit = 20) {
  return useQuery({
    queryKey: ['notifications', page, limit],
    queryFn: () => notificationService.getNotifications(page, limit),
  });
}
