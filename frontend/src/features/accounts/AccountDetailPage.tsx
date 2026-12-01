import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowLeftRight } from 'lucide-react';
import { useAccountById, useAccountHistory } from '../../hooks/useAccounts';
import { extractErrorMessage } from '../../services/api';
import { formatDateTime, formatMinorCurrency } from '../../utils/format';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ErrorAlert } from '../../components/ErrorAlert';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { StatusBadge } from '../../components/StatusBadge';

export function AccountDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: account, isLoading, error } = useAccountById(id);
  const { data: history = [], isLoading: historyLoading } = useAccountHistory(id);

  if (isLoading) {
    return <LoadingSpinner label="Loading account details..." />;
  }

  if (error || !account) {
    return (
      <div className="space-y-4">
        <Link to="/accounts" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1e3a5f] hover:underline">
          <ArrowLeft className="h-4 w-4" />
          Back to Accounts
        </Link>
        <ErrorAlert message={extractErrorMessage(error, 'Account could not be loaded.')} />
      </div>
    );
  }

  // Chronological points for simple SVG balance sparkline
  const chartPoints = [...history].reverse();
  const maxBal = Math.max(...chartPoints.map((h) => h.newBalanceMinor), account.balanceMinor, 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            to="/accounts"
            className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-[#1e3a5f] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            All Accounts
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">
              {account.accountType} · {account.accountNumber}
            </h1>
            <StatusBadge status={account.status} />
          </div>
          <p className="mt-1 font-mono text-xs text-slate-500">Account ID: {account.id}</p>
        </div>

        <Link to={`/transfer?source=${account.id}`}>
          <Button>
            <ArrowLeftRight className="h-4 w-4" />
            Send From This Account
          </Button>
        </Link>
      </div>

      {/* Balances */}
      <div className="grid gap-5 sm:grid-cols-3">
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Ledger Balance</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{account.balanceFormatted}</p>
        </Card>
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Available Balance</p>
          <p className="mt-2 text-2xl font-bold text-emerald-700">{account.availableBalanceFormatted}</p>
        </Card>
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Currency &amp; Version</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {account.currency} <span className="text-sm font-normal text-slate-500">v{account.version}</span>
          </p>
        </Card>
      </div>

      {/* Balance Trend Visualization */}
      {chartPoints.length > 1 && (
        <Card title="Balance Progression" subtitle="Historical balance snapshots after each atomic update">
          <div className="h-44 w-full">
            <svg viewBox="0 0 600 140" className="h-full w-full overflow-visible">
              <polyline
                fill="none"
                stroke="#1e3a5f"
                strokeWidth="2.5"
                strokeLinejoin="round"
                points={chartPoints
                  .map((pt, idx) => {
                    const x = (idx / Math.max(chartPoints.length - 1, 1)) * 580 + 10;
                    const y = 125 - (pt.newBalanceMinor / maxBal) * 105;
                    return `${x},${y}`;
                  })
                  .join(' ')}
              />
              {chartPoints.map((pt, idx) => {
                const x = (idx / Math.max(chartPoints.length - 1, 1)) * 580 + 10;
                const y = 125 - (pt.newBalanceMinor / maxBal) * 105;
                return <circle key={pt.id} cx={x} cy={y} r="4" fill="#1e3a5f" />;
              })}
            </svg>
          </div>
        </Card>
      )}

      {/* Balance History Table */}
      <Card title="Balance Mutation History">
        {historyLoading ? (
          <LoadingSpinner label="Loading balance history..." />
        ) : history.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">No balance mutations recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="pb-3 pr-4">Operation</th>
                  <th className="pb-3 pr-4">Amount</th>
                  <th className="pb-3 pr-4">Previous</th>
                  <th className="pb-3 pr-4">New Balance</th>
                  <th className="pb-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 pr-4 font-medium text-slate-900">{item.operation}</td>
                    <td className="py-3 pr-4 font-semibold text-slate-800">
                      {formatMinorCurrency(item.amountMinor, account.currency)}
                    </td>
                    <td className="py-3 pr-4 text-slate-600">
                      {formatMinorCurrency(item.previousBalanceMinor, account.currency)}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-slate-900">
                      {formatMinorCurrency(item.newBalanceMinor, account.currency)}
                    </td>
                    <td className="py-3 text-xs text-slate-500">{formatDateTime(item.createdAt)}</td>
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
