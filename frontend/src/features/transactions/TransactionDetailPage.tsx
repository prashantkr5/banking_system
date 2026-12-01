import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { useTransferById, useTransferLedger } from '../../hooks/useTransfers';
import { extractErrorMessage } from '../../services/api';
import { formatDateTime } from '../../utils/format';
import { Card } from '../../components/Card';
import { ErrorAlert } from '../../components/ErrorAlert';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { StatusBadge } from '../../components/StatusBadge';

export function TransactionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: transfer, isLoading, error } = useTransferById(id);
  const { data: ledgerTx, isLoading: ledgerLoading } = useTransferLedger(id);

  if (isLoading) {
    return <LoadingSpinner label="Loading transfer saga & ledger details..." />;
  }

  if (error || !transfer) {
    return (
      <div className="space-y-4">
        <Link
          to="/transactions"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1e3a5f] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Transactions
        </Link>
        <ErrorAlert message={extractErrorMessage(error, 'Transfer record not found.')} />
      </div>
    );
  }

  const steps = transfer.steps ?? [];

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/transactions"
          className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-[#1e3a5f] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          All Transactions
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-900">{transfer.amountFormatted}</h1>
          <StatusBadge status={transfer.status} />
        </div>
        <p className="mt-1 font-mono text-xs text-slate-500">Transfer ID: {transfer.id}</p>
      </div>

      {transfer.failureReason && (
        <ErrorAlert title="Failure / Compensation Notice" message={transfer.failureReason} />
      )}

      {/* Metadata Summary */}
      <Card title="Transfer Summary">
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">Source Account</dt>
            <dd className="mt-1 font-mono text-xs text-slate-900">{transfer.sourceAccountId}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">Destination Account</dt>
            <dd className="mt-1 font-mono text-xs text-slate-900">{transfer.destinationAccountId}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">Idempotency Key</dt>
            <dd className="mt-1 font-mono text-xs text-slate-900">{transfer.idempotencyKey}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">Completed At</dt>
            <dd className="mt-1 text-slate-900">{formatDateTime(transfer.completedAt)}</dd>
          </div>
        </dl>
      </Card>

      {/* Saga Orchestration Timeline */}
      <Card title="Saga Execution Steps" subtitle="Distributed workflow state transitions">
        {steps.length === 0 ? (
          <p className="text-sm text-slate-500">No saga steps recorded.</p>
        ) : (
          <ol className="space-y-3">
            {steps.map((step) => {
              const Icon =
                step.status === 'COMPLETED'
                  ? CheckCircle2
                  : step.status === 'FAILED'
                    ? XCircle
                    : Clock;
              const iconColor =
                step.status === 'COMPLETED'
                  ? 'text-emerald-600'
                  : step.status === 'FAILED'
                    ? 'text-red-600'
                    : 'text-amber-600';

              return (
                <li
                  key={step.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`h-5 w-5 ${iconColor}`} />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{step.stepName}</p>
                      {step.errorMessage && (
                        <p className="text-xs text-red-600">{step.errorMessage}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="hidden text-xs text-slate-500 sm:inline">
                      {formatDateTime(step.updatedAt)}
                    </span>
                    <StatusBadge status={step.status} />
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </Card>

      {/* Immutable Double-Entry Ledger Entries */}
      <Card
        title="Double-Entry Ledger Journal"
        subtitle="Immutable balanced DEBIT and CREDIT postings"
        action={<BookOpen className="h-4 w-4 text-slate-400" />}
      >
        {ledgerLoading ? (
          <LoadingSpinner label="Loading ledger entries..." />
        ) : !ledgerTx || ledgerTx.entries.length === 0 ? (
          <p className="text-sm text-slate-500">
            No double-entry ledger transaction posted for this transfer.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="pb-3 pr-4">Entry Type</th>
                  <th className="pb-3 pr-4">Account UUID</th>
                  <th className="pb-3 pr-4">Amount</th>
                  <th className="pb-3">Posted At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ledgerTx.entries.map((entry) => (
                  <tr key={entry.id}>
                    <td className="py-3 pr-4">
                      <StatusBadge status={entry.entryType} />
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-700">{entry.accountId}</td>
                    <td className="py-3 pr-4 font-bold text-slate-900">{entry.amountFormatted}</td>
                    <td className="py-3 text-xs text-slate-500">{formatDateTime(entry.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
