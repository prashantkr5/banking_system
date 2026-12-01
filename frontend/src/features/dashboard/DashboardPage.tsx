import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowUpRight,
  Landmark,
  PlusCircle,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { useCreateCustomerProfile, useMyCustomerProfile } from '../../hooks/useCustomer';
import { useAccountsByCustomer } from '../../hooks/useAccounts';
import { useTransferHistory } from '../../hooks/useTransfers';
import { extractErrorMessage } from '../../services/api';
import { formatDateTime, formatMinorCurrency, maskAccountNumber } from '../../utils/format';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ErrorAlert } from '../../components/ErrorAlert';
import { Input } from '../../components/Input';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { StatusBadge } from '../../components/StatusBadge';

export function DashboardPage() {
  const { data: customer, isLoading: customerLoading, error: customerError } = useMyCustomerProfile();
  const createCustomer = useCreateCustomerProfile();

  const { data: accounts = [], isLoading: accountsLoading } = useAccountsByCustomer(customer?.id);
  const { data: transferData, isLoading: transfersLoading } = useTransferHistory(1, 5);

  const [onboardingError, setOnboardingError] = useState<string | null>(null);
  const [formState, setFormState] = useState({
    firstName: '',
    lastName: '',
    dateOfBirth: '1995-01-15',
    phoneNumber: '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'US',
  });

  const handleCreateProfile = async (e: FormEvent) => {
    e.preventDefault();
    setOnboardingError(null);
    try {
      await createCustomer.mutateAsync({
        firstName: formState.firstName.trim(),
        lastName: formState.lastName.trim(),
        dateOfBirth: formState.dateOfBirth,
        phoneNumber: formState.phoneNumber.trim(),
        street: formState.street.trim(),
        city: formState.city.trim(),
        state: formState.state.trim() || undefined,
        postalCode: formState.postalCode.trim(),
        country: formState.country.trim().toUpperCase(),
      });
    } catch (err) {
      setOnboardingError(extractErrorMessage(err, 'Could not save customer profile.'));
    }
  };

  if (customerLoading) {
    return <LoadingSpinner label="Loading your banking overview..." />;
  }

  // Show onboarding form when the user does not have a customer profile yet
  if (!customer && customerError) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Complete Your Customer Profile</h1>
          <p className="mt-1 text-sm text-slate-500">
            Provide your identity details once to unlock checking, savings, and wire transfers.
          </p>
        </div>

        <Card title="KYC Onboarding Details">
          {onboardingError && (
            <div className="mb-5">
              <ErrorAlert message={onboardingError} />
            </div>
          )}

          <form onSubmit={(e) => void handleCreateProfile(e)} className="grid gap-4 sm:grid-cols-2">
            <Input
              label="First Name"
              value={formState.firstName}
              onChange={(e) => setFormState((s) => ({ ...s, firstName: e.target.value }))}
              required
            />
            <Input
              label="Last Name"
              value={formState.lastName}
              onChange={(e) => setFormState((s) => ({ ...s, lastName: e.target.value }))}
              required
            />
            <Input
              label="Date of Birth"
              type="date"
              value={formState.dateOfBirth}
              onChange={(e) => setFormState((s) => ({ ...s, dateOfBirth: e.target.value }))}
              required
            />
            <Input
              label="Phone Number"
              placeholder="+15551234567"
              value={formState.phoneNumber}
              onChange={(e) => setFormState((s) => ({ ...s, phoneNumber: e.target.value }))}
              required
            />
            <div className="sm:col-span-2">
              <Input
                label="Street Address"
                value={formState.street}
                onChange={(e) => setFormState((s) => ({ ...s, street: e.target.value }))}
                required
              />
            </div>
            <Input
              label="City"
              value={formState.city}
              onChange={(e) => setFormState((s) => ({ ...s, city: e.target.value }))}
              required
            />
            <Input
              label="State / Region"
              value={formState.state}
              onChange={(e) => setFormState((s) => ({ ...s, state: e.target.value }))}
            />
            <Input
              label="Postal Code"
              value={formState.postalCode}
              onChange={(e) => setFormState((s) => ({ ...s, postalCode: e.target.value }))}
              required
            />
            <Input
              label="Country (2-letter ISO)"
              maxLength={2}
              placeholder="US"
              value={formState.country}
              onChange={(e) => setFormState((s) => ({ ...s, country: e.target.value.toUpperCase() }))}
              required
            />

            <div className="pt-2 sm:col-span-2">
              <Button type="submit" isLoading={createCustomer.isPending}>
                Create Customer Profile
              </Button>
            </div>
          </form>
        </Card>
      </div>
    );
  }

  const totalBalanceMinor = accounts.reduce((sum, acc) => sum + acc.balanceMinor, 0);
  const totalAvailableMinor = accounts.reduce((sum, acc) => sum + acc.availableBalanceMinor, 0);
  const primaryCurrency = accounts[0]?.currency ?? 'USD';
  const recentTransfers = transferData?.transfers ?? [];

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {customer?.firstName ?? 'Customer'}
          </h1>
          <div className="mt-1 flex items-center gap-2 text-sm text-slate-500">
            <span>KYC Verification:</span>
            <StatusBadge status={customer?.kycStatus ?? 'PENDING'} />
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link to="/accounts">
            <Button variant="secondary">
              <PlusCircle className="h-4 w-4" />
              Open Account
            </Button>
          </Link>
          <Link to="/transfer">
            <Button>
              <ArrowLeftRight className="h-4 w-4" />
              New Transfer
            </Button>
          </Link>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl bg-[#1e3a5f] p-6 text-white shadow-sm">
          <div className="flex items-center justify-between text-blue-200">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Balance</span>
            <Landmark className="h-5 w-5" />
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight">
            {formatMinorCurrency(totalBalanceMinor, primaryCurrency)}
          </p>
          <p className="mt-2 text-xs text-blue-200">
            Available: {formatMinorCurrency(totalAvailableMinor, primaryCurrency)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Active Accounts</span>
            <Wallet className="h-5 w-5 text-[#1e3a5f]" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">{accounts.length}</p>
          <p className="mt-2 text-xs text-slate-500">
            {accounts.filter((a) => a.status === 'ACTIVE').length} operational accounts
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Recent Transfers</span>
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {transferData?.meta.total ?? recentTransfers.length}
          </p>
          <p className="mt-2 text-xs text-slate-500">Protected by idempotency &amp; double-entry</p>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card
          title="Your Accounts"
          subtitle="Balances shown in account currency"
          action={
            <Link to="/accounts" className="text-xs font-semibold text-[#1e3a5f] hover:underline">
              Manage all
            </Link>
          }
        >
          {accountsLoading ? (
            <LoadingSpinner label="Fetching accounts..." />
          ) : accounts.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-500">You have no bank accounts yet.</p>
              <Link to="/accounts" className="mt-3 inline-block">
                <Button variant="secondary">Open Your First Account</Button>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {accounts.map((account) => (
                <Link
                  key={account.id}
                  to={`/accounts/${account.id}`}
                  className="flex items-center justify-between py-3.5 transition-colors hover:bg-slate-50 -mx-2 px-2 rounded-lg"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {account.accountType}
                      </span>
                      <StatusBadge status={account.status} />
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {maskAccountNumber(account.accountNumber)} · {account.currency}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-slate-900">{account.balanceFormatted}</p>
                    <p className="text-xs text-slate-500">Avail: {account.availableBalanceFormatted}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card
          title="Recent Transfers"
          subtitle="Latest Saga-coordinated movements"
          action={
            <Link to="/transactions" className="text-xs font-semibold text-[#1e3a5f] hover:underline">
              View history
            </Link>
          }
        >
          {transfersLoading ? (
            <LoadingSpinner label="Fetching transfers..." />
          ) : recentTransfers.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-500">No transfers recorded yet.</p>
              <Link to="/transfer" className="mt-3 inline-block">
                <Button variant="secondary">Initiate a Transfer</Button>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentTransfers.map((tx) => (
                <Link
                  key={tx.id}
                  to={`/transactions/${tx.id}`}
                  className="flex items-center justify-between py-3.5 transition-colors hover:bg-slate-50 -mx-2 px-2 rounded-lg"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-slate-900">
                        {tx.description || 'Account Transfer'}
                      </span>
                      <StatusBadge status={tx.status} />
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">{formatDateTime(tx.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-2 pl-4">
                    <span className="text-sm font-bold text-slate-900">{tx.amountFormatted}</span>
                    <ArrowUpRight className="h-4 w-4 text-slate-400" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
