import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Check, Plus, Wallet } from 'lucide-react';
import { useMyCustomerProfile } from '../../hooks/useCustomer';
import { useAccountsByCustomer, useCreateAccount } from '../../hooks/useAccounts';
import { extractErrorMessage } from '../../services/api';
import type { AccountType, Currency } from '../../types/api.types';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ErrorAlert } from '../../components/ErrorAlert';
import { Input } from '../../components/Input';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { StatusBadge } from '../../components/StatusBadge';

export function AccountsPage() {
  const { data: customer, isLoading: customerLoading } = useMyCustomerProfile();
  const { data: accounts = [], isLoading: accountsLoading } = useAccountsByCustomer(customer?.id);
  const createAccount = useCreateAccount();

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [accountType, setAccountType] = useState<AccountType>('CHECKING');
  const [currency, setCurrency] = useState<Currency>('USD');
  const [initialDeposit, setInitialDeposit] = useState('1000');
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCreateAccount = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!customer) {
      setFormError('Please complete your customer profile on the Dashboard first.');
      return;
    }

    const depositNum = Number(initialDeposit);
    if (Number.isNaN(depositNum) || depositNum < 0) {
      setFormError('Initial deposit must be a non-negative number.');
      return;
    }

    try {
      await createAccount.mutateAsync({
        customerId: customer.id,
        accountType,
        currency,
        initialDeposit: depositNum,
      });
      setShowCreateForm(false);
      setInitialDeposit('0');
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Failed to create bank account.'));
    }
  };

  const handleCopyId = async (id: string) => {
    await navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (customerLoading || accountsLoading) {
    return <LoadingSpinner label="Loading accounts..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Bank Accounts</h1>
          <p className="mt-1 text-sm text-slate-500">
            View balances, inspect account IDs for transfers, or open a new account
          </p>
        </div>

        <Button onClick={() => setShowCreateForm((v) => !v)} disabled={!customer}>
          <Plus className="h-4 w-4" />
          {showCreateForm ? 'Cancel' : 'Open New Account'}
        </Button>
      </div>

      {!customer && (
        <ErrorAlert
          title="Profile required"
          message="Complete your customer profile on the Dashboard before opening a bank account."
        />
      )}

      {showCreateForm && (
        <Card title="Open a New Bank Account">
          {formError && (
            <div className="mb-4">
              <ErrorAlert message={formError} />
            </div>
          )}

          <form onSubmit={(e) => void handleCreateAccount(e)} className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label htmlFor="accountType" className="block text-sm font-medium text-slate-700">
                Account Type
              </label>
              <select
                id="accountType"
                value={accountType}
                onChange={(e) => setAccountType(e.target.value as AccountType)}
                className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/20"
              >
                <option value="CHECKING">Checking</option>
                <option value="SAVINGS">Savings</option>
                <option value="BUSINESS">Business</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="currency" className="block text-sm font-medium text-slate-700">
                Currency
              </label>
              <select
                id="currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as Currency)}
                className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/20"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="INR">INR (₹)</option>
              </select>
            </div>

            <Input
              label="Initial Deposit"
              type="number"
              min="0"
              step="0.01"
              value={initialDeposit}
              onChange={(e) => setInitialDeposit(e.target.value)}
            />

            <div className="sm:col-span-3">
              <Button type="submit" isLoading={createAccount.isPending}>
                Confirm &amp; Open Account
              </Button>
            </div>
          </form>
        </Card>
      )}

      {accounts.length === 0 ? (
        <Card>
          <div className="py-10 text-center">
            <Wallet className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-base font-semibold text-slate-900">No Accounts Found</h3>
            <p className="mt-1 text-sm text-slate-500">
              Open a checking or savings account to start sending and receiving money.
            </p>
          </div>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {accounts.map((acc) => (
            <div
              key={acc.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#1e3a5f]">
                    {acc.accountType}
                  </span>
                  <StatusBadge status={acc.status} />
                </div>

                <p className="mt-4 text-2xl font-bold text-slate-900">{acc.balanceFormatted}</p>
                <p className="mt-1 text-xs text-slate-500">
                  Available: {acc.availableBalanceFormatted}
                </p>

                <div className="mt-4 space-y-1.5 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span>Account #</span>
                    <span className="font-mono font-semibold text-slate-800">{acc.accountNumber}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>UUID</span>
                    <button
                      type="button"
                      onClick={() => void handleCopyId(acc.id)}
                      className="inline-flex items-center gap-1 font-mono text-slate-700 hover:text-[#1e3a5f]"
                      title="Copy full Account UUID"
                    >
                      <span>{acc.id.slice(0, 8)}…</span>
                      {copiedId === acc.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex gap-2 border-t border-slate-100 pt-4">
                <Link to={`/accounts/${acc.id}`} className="flex-1">
                  <Button variant="secondary" className="w-full">
                    Details
                  </Button>
                </Link>
                <Link to={`/transfer?source=${acc.id}`} className="flex-1">
                  <Button className="w-full">Transfer</Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
