import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { v4 as uuidv4 } from 'uuid';
import { ArrowLeftRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useMyCustomerProfile } from '../../hooks/useCustomer';
import { useAccountsByCustomer } from '../../hooks/useAccounts';
import { useInitiateTransfer } from '../../hooks/useTransfers';
import { extractErrorMessage } from '../../services/api';
import type { Currency } from '../../types/api.types';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ErrorAlert } from '../../components/ErrorAlert';
import { Input } from '../../components/Input';
import { LoadingSpinner } from '../../components/LoadingSpinner';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function TransferPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedSource = searchParams.get('source') ?? '';

  const { data: customer, isLoading: customerLoading } = useMyCustomerProfile();
  const { data: accounts = [], isLoading: accountsLoading } = useAccountsByCustomer(customer?.id);
  const initiateTransfer = useInitiateTransfer();

  const activeAccounts = accounts.filter((a) => a.status === 'ACTIVE');

  const [sourceAccountId, setSourceAccountId] = useState(preselectedSource);
  const [destinationAccountId, setDestinationAccountId] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>('USD');
  const [description, setDescription] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState(() => uuidv4());
  const [confirmStep, setConfirmStep] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const effectiveSourceId = sourceAccountId || activeAccounts[0]?.id || '';
  const selectedSourceAccount = activeAccounts.find((a) => a.id === effectiveSourceId);

  const handleReview = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!effectiveSourceId) {
      setFormError('Select a valid active source account.');
      return;
    }
    if (!UUID_REGEX.test(destinationAccountId.trim())) {
      setFormError('Destination account ID must be a valid UUID.');
      return;
    }
    if (effectiveSourceId === destinationAccountId.trim()) {
      setFormError('Source and destination accounts cannot be identical.');
      return;
    }

    const numericAmount = Number(amount);
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setFormError('Transfer amount must be greater than zero.');
      return;
    }

    if (selectedSourceAccount && Math.round(numericAmount * 100) > selectedSourceAccount.availableBalanceMinor) {
      setFormError('Transfer amount exceeds available balance on the selected account.');
      return;
    }

    setConfirmStep(true);
  };

  const handleConfirmTransfer = async () => {
    setFormError(null);
    try {
      const created = await initiateTransfer.mutateAsync({
        payload: {
          sourceAccountId: effectiveSourceId,
          destinationAccountId: destinationAccountId.trim(),
          amount: Number(amount),
          currency: selectedSourceAccount?.currency ?? currency,
          description: description.trim() || undefined,
        },
        idempotencyKey,
      });
      setIdempotencyKey(uuidv4());
      navigate(`/transactions/${created.id}`);
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Transfer could not be completed.'));
      setConfirmStep(false);
    }
  };

  if (customerLoading || accountsLoading) {
    return <LoadingSpinner label="Preparing transfer workspace..." />;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Send Money</h1>
        <p className="mt-1 text-sm text-slate-500">
          Transfers execute via an idempotent Saga with real-time risk evaluation and double-entry bookkeeping
        </p>
      </div>

      {activeAccounts.length === 0 ? (
        <Card>
          <div className="py-8 text-center">
            <p className="text-sm text-slate-600">
              You need at least one active account before initiating transfers.
            </p>
            <Link to="/accounts" className="mt-4 inline-block">
              <Button>Go to Accounts</Button>
            </Link>
          </div>
        </Card>
      ) : (
        <Card
          title={confirmStep ? 'Confirm Transfer Details' : 'Transfer Details'}
          subtitle={`Idempotency Key: ${idempotencyKey}`}
        >
          {formError && (
            <div className="mb-5">
              <ErrorAlert title="Transfer validation error" message={formError} />
            </div>
          )}

          {!confirmStep ? (
            <form onSubmit={(e) => handleReview(e)} className="space-y-5">
              <div className="space-y-1.5">
                <label htmlFor="sourceAccount" className="block text-sm font-medium text-slate-700">
                  From Account
                </label>
                <select
                  id="sourceAccount"
                  value={effectiveSourceId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSourceAccountId(nextId);
                    const found = activeAccounts.find((a) => a.id === nextId);
                    if (found) setCurrency(found.currency);
                  }}
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/20"
                >
                  {activeAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.accountType} ({acc.accountNumber}) — Avail: {acc.availableBalanceFormatted}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Input
                  label="Destination Account UUID"
                  placeholder="e.g. 550e8400-e29b-41d4-a716-446655440000"
                  value={destinationAccountId}
                  onChange={(e) => setDestinationAccountId(e.target.value)}
                  required
                />
                {activeAccounts.length > 1 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <span className="text-xs text-slate-500">Quick fill own account:</span>
                    {activeAccounts
                      .filter((a) => a.id !== effectiveSourceId)
                      .map((acc) => (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => setDestinationAccountId(acc.id)}
                          className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-[#1e3a5f] hover:bg-slate-200"
                        >
                          {acc.accountType} ({acc.accountNumber.slice(-4)})
                        </button>
                      ))}
                  </div>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />

                <div className="space-y-1.5">
                  <label htmlFor="txCurrency" className="block text-sm font-medium text-slate-700">
                    Currency
                  </label>
                  <select
                    id="txCurrency"
                    value={selectedSourceAccount?.currency ?? currency}
                    onChange={(e) => setCurrency(e.target.value as Currency)}
                    className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/20"
                  >
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                    <option value="INR">INR</option>
                  </select>
                </div>
              </div>

              <Input
                label="Description (Optional)"
                maxLength={255}
                placeholder="Invoice payment, savings top-up, etc."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />

              <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  <span>Protected against duplicate submission</span>
                </div>
                <Button type="submit">
                  <ArrowLeftRight className="h-4 w-4" />
                  Review Transfer
                </Button>
              </div>
            </form>
          ) : (
            <div className="space-y-6">
              <div className="space-y-3 rounded-xl bg-slate-50 p-5 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">From Account</span>
                  <span className="font-semibold text-slate-900">
                    {selectedSourceAccount?.accountType} ({selectedSourceAccount?.accountNumber})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">To Account UUID</span>
                  <span className="font-mono text-xs font-semibold text-slate-900">
                    {destinationAccountId}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-3">
                  <span className="text-slate-500">Amount</span>
                  <span className="text-lg font-bold text-[#1e3a5f]">
                    {Number(amount).toFixed(2)} {selectedSourceAccount?.currency ?? currency}
                  </span>
                </div>
                {description && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Description</span>
                    <span className="text-slate-800">{description}</span>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setConfirmStep(false)}
                  disabled={initiateTransfer.isPending}
                >
                  Edit Details
                </Button>
                <Button
                  type="button"
                  isLoading={initiateTransfer.isPending}
                  onClick={() => void handleConfirmTransfer()}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Confirm &amp; Execute Transfer
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
