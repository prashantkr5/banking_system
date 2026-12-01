interface StatusBadgeProps {
  status: string;
}

const STATUS_STYLE_MAP: Record<string, string> = {
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  VERIFIED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  SENT: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CREDIT: 'bg-emerald-50 text-emerald-700 border-emerald-200',

  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  PROCESSING: 'bg-blue-50 text-blue-700 border-blue-200',
  IN_REVIEW: 'bg-blue-50 text-blue-700 border-blue-200',

  COMPENSATED: 'bg-orange-50 text-orange-700 border-orange-200',
  LOCKED: 'bg-orange-50 text-orange-700 border-orange-200',
  DEBIT: 'bg-slate-100 text-slate-700 border-slate-200',

  FAILED: 'bg-red-50 text-red-700 border-red-200',
  REJECTED: 'bg-red-50 text-red-700 border-red-200',
  FROZEN: 'bg-red-50 text-red-700 border-red-200',
  CLOSED: 'bg-slate-100 text-slate-600 border-slate-200',
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const style = STATUS_STYLE_MAP[status] ?? 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${style}`}
    >
      {status}
    </span>
  );
}
