import { apiClient } from './api';

/**
 * Backend services reachable from the browser, keyed by the path segment used under
 * `/health/<key>` (dev proxy / gateway) — mirrors the `/v1/<key>` API prefixes.
 */
export const BACKEND_SERVICES = [
  { key: 'auth', label: 'Auth' },
  { key: 'customers', label: 'Customer' },
  { key: 'accounts', label: 'Account' },
  { key: 'transfers', label: 'Transfer' },
  { key: 'ledger', label: 'Ledger' },
  { key: 'risk', label: 'Risk' },
  { key: 'notifications', label: 'Notification' },
] as const;

export interface ServiceHealth {
  key: string;
  label: string;
  up: boolean;
  httpStatus: number | null;
  latencyMs: number;
  error?: string;
}

async function checkService(key: string, label: string): Promise<ServiceHealth> {
  const started = performance.now();
  try {
    const res = await apiClient.get<{ status?: string }>(`/health/${key}`, { timeout: 5000 });
    return {
      key,
      label,
      up: res.status === 200 && res.data?.status === 'UP',
      httpStatus: res.status,
      latencyMs: Math.round(performance.now() - started),
    };
  } catch (err) {
    const status =
      typeof err === 'object' && err !== null && 'response' in err
        ? ((err as { response?: { status?: number } }).response?.status ?? null)
        : null;
    return {
      key,
      label,
      up: false,
      httpStatus: status,
      latencyMs: Math.round(performance.now() - started),
      error: err instanceof Error ? err.message : 'Request failed',
    };
  }
}

export const healthService = {
  /** Calls every service's liveness endpoint through the API client; never throws. */
  async checkAll(): Promise<ServiceHealth[]> {
    return Promise.all(BACKEND_SERVICES.map((s) => checkService(s.key, s.label)));
  },
};
