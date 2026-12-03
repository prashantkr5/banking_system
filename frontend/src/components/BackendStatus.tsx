import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Loader2, RefreshCw, XCircle } from 'lucide-react';
import { API_BASE_URL } from '../services/api';
import { healthService } from '../services/health.service';

/** Minimal diagnostic: shows whether the browser can actually reach the backend. */
export function BackendStatus() {
  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['backend-health'],
    queryFn: () => healthService.checkAll(),
    refetchInterval: 30_000,
    retry: false,
  });

  const up = data?.filter((s) => s.up).length ?? 0;
  const total = data?.length ?? 0;
  const auth = data?.find((s) => s.key === 'auth');

  let tone = 'border-slate-200 bg-white text-slate-600';
  let summary = 'Checking backend connection…';
  let icon = <Loader2 className="h-4 w-4 animate-spin" />;

  if (!isLoading && data) {
    if (auth?.up && up === total) {
      tone = 'border-emerald-200 bg-emerald-50 text-emerald-800';
      summary = `Backend connected — ${up}/${total} services up`;
      icon = <CheckCircle2 className="h-4 w-4" />;
    } else if (up > 0) {
      tone = 'border-amber-200 bg-amber-50 text-amber-800';
      summary = `Backend partially available — ${up}/${total} services up`;
      icon = <XCircle className="h-4 w-4" />;
    } else {
      tone = 'border-red-200 bg-red-50 text-red-800';
      summary = 'Backend unreachable';
      icon = <XCircle className="h-4 w-4" />;
    }
  }

  return (
    <div
      className={`mt-6 rounded-xl border px-4 py-3 text-xs ${tone}`}
      role="status"
      data-testid="backend-status"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 font-semibold">
          {icon}
          {summary}
        </span>
        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="rounded p-1 hover:bg-black/5 disabled:opacity-50"
          aria-label="Re-check backend connection"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
        </button>
      </div>
      {data && (
        <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1">
          {data.map((s) => (
            <li key={s.key} className="flex items-center justify-between">
              <span>{s.label}</span>
              <span className="font-mono">
                {s.up ? `${s.httpStatus} · ${s.latencyMs}ms` : (s.httpStatus ?? 'no response')}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 font-mono opacity-70">API: {API_BASE_URL}</p>
    </div>
  );
}
