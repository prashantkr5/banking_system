import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { accountService } from '../services/account.service';
import type { CreateAccountPayload } from '../types/api.types';

export function useAccountsByCustomer(customerId?: string) {
  return useQuery({
    queryKey: ['accounts', 'customer', customerId],
    queryFn: () => accountService.getAccountsByCustomer(customerId!),
    enabled: Boolean(customerId),
  });
}

export function useAccountById(accountId?: string) {
  return useQuery({
    queryKey: ['accounts', accountId],
    queryFn: () => accountService.getAccountById(accountId!),
    enabled: Boolean(accountId),
  });
}

export function useAccountHistory(accountId?: string) {
  return useQuery({
    queryKey: ['accounts', accountId, 'history'],
    queryFn: () => accountService.getAccountHistory(accountId!),
    enabled: Boolean(accountId),
  });
}

export function useCreateAccount() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateAccountPayload) => accountService.createAccount(payload),
    onSuccess: (account) => {
      void queryClient.invalidateQueries({ queryKey: ['accounts', 'customer', account.customerId] });
      void queryClient.invalidateQueries({ queryKey: ['accounts'] });
    },
  });
}
