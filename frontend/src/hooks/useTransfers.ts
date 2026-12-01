import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { transferService } from '../services/transfer.service';
import { ledgerService } from '../services/ledger.service';
import type { InitiateTransferPayload } from '../types/api.types';

export function useTransferHistory(page = 1, limit = 20) {
  return useQuery({
    queryKey: ['transfers', 'history', page, limit],
    queryFn: () => transferService.getHistory(page, limit),
  });
}

export function useTransferById(transferId?: string) {
  return useQuery({
    queryKey: ['transfers', transferId],
    queryFn: () => transferService.getTransferById(transferId!),
    enabled: Boolean(transferId),
  });
}

export function useTransferLedger(transferId?: string) {
  return useQuery({
    queryKey: ['ledger', 'transfer', transferId],
    queryFn: () => ledgerService.getTransactionByTransferId(transferId!),
    enabled: Boolean(transferId),
    retry: false,
  });
}

export function useInitiateTransfer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      payload,
      idempotencyKey,
    }: {
      payload: InitiateTransferPayload;
      idempotencyKey?: string;
    }) => transferService.initiateTransfer(payload, idempotencyKey),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['transfers'] });
      void queryClient.invalidateQueries({ queryKey: ['accounts'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}
