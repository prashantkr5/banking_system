import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { customerService } from '../services/customer.service';
import type { CreateCustomerPayload } from '../types/api.types';
import { useAuth } from './useAuth';

export function useMyCustomerProfile() {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: ['customer', 'me'],
    queryFn: () => customerService.getMyProfile(),
    enabled: isAuthenticated,
    retry: false,
  });
}

export function useCreateCustomerProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateCustomerPayload) => customerService.createProfile(payload),
    onSuccess: (customer) => {
      queryClient.setQueryData(['customer', 'me'], customer);
    },
  });
}
