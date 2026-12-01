import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ExternalLink, History } from 'lucide-react';
import { useTransferHistory } from '../../hooks/useTransfers';
import { extractErrorMessage } from '../../services/api';
import { formatDateTime, truncateId } from '../../utils/format';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ErrorAlert } from '../../components/ErrorAlert';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { StatusBadge } from '../../components/StatusBadge';

export function TransactionHistoryPage() {
  const [page, setPage] = useState(1);
  const limit = 10;

  const { data, isLoading, error } = useTransferHistory(page, limit);
  const transfers = data?.transfers ?? [];
  const meta = data?.meta;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Transaction History</h1>
          <p className="mt-1 text-sm text-slate-500">
            Audit trail of initiated, completed, and compensated transfers
          </p>
        </div>
        <Link to="/transfer">
          <Button>New Transfer</Button>
        </Link>
      </div>

      {error && <ErrorAlert message={extractErrorMessage(error, 'Failed to load transfer history.')} />}

      <Card>
        {isLoading ? (
          <LoadingSpinner label="Loading transactions..." />
        ) : transfers.length === 0 ? (
          <div className="py-12 text-center">
            <History className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-base font-semibold text-slate-900">No Transactions Yet</h3>
            <p className="mt-1 text-sm text-slate-500">
              Your completed and pending money transfers will appear here.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="pb-3 pr-4">Transfer ID</th>
                    <th className="pb-3 pr-4">Source → Destination</th>
                    <th className="pb-3 pr-4">Amount</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 pr-4">Created</th>
                    <th className="pb-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transfers.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50">
                      <td className="py-3.5 pr-4 font-mono text-xs text-slate-700">
                        {truncateId(tx.id)}
                      </td>
                      <td className="py-3.5 pr-4">
                        <p className="font-medium text-slate-900">
                          {tx.description || 'Inter-account transfer'}
                        </p>
                        <p className="font-mono text-xs text-slate-500">
                          {truncateId(tx.sourceAccountId, 6)} → {truncateId(tx.destinationAccountId, 6)}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4 font-bold text-slate-900">{tx.amountFormatted}</td>
                      <td className="py-3.5 pr-4">
                        <StatusBadge status={tx.status} />
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-500">
                        {formatDateTime(tx.createdAt)}
                      </td>
                      <td className="py-3.5 text-right">
                        <Link
                          to={`/transactions/${tx.id}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#1e3a5f] hover:underline"
                        >
                          Inspect
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {meta && meta.totalPages > 1 && (
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-sm text-slate-600">
                <span>
                  Page {meta.page} of {meta.totalPages} ({meta.total} total)
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Prev
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={page >= meta.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
