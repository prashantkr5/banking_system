import { useState } from 'react';
import { Bell, ChevronLeft, ChevronRight } from 'lucide-react';
import { useNotifications } from '../../hooks/useNotifications';
import { extractErrorMessage } from '../../services/api';
import { formatDateTime } from '../../utils/format';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ErrorAlert } from '../../components/ErrorAlert';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { StatusBadge } from '../../components/StatusBadge';

export function NotificationsPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading, error } = useNotifications(page, 15);
  const notifications = data?.notifications ?? [];
  const meta = data?.meta;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
        <p className="mt-1 text-sm text-slate-500">
          Real-time alerts published from Kafka banking domain events
        </p>
      </div>

      {error && <ErrorAlert message={extractErrorMessage(error, 'Could not load notifications.')} />}

      <Card>
        {isLoading ? (
          <LoadingSpinner label="Loading notifications..." />
        ) : notifications.length === 0 ? (
          <div className="py-12 text-center">
            <Bell className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-base font-semibold text-slate-900">No Notifications</h3>
            <p className="mt-1 text-sm text-slate-500">
              Account creations and transfer alerts will appear here.
            </p>
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-100">
              {notifications.map((item) => (
                <div key={item.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">{item.subject}</span>
                      <StatusBadge status={item.status} />
                    </div>
                    <p className="mt-1 text-sm text-slate-600">{item.body}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      Topic: {item.eventType} · Channel: {item.channel}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-slate-500">
                    {formatDateTime(item.createdAt)}
                  </span>
                </div>
              ))}
            </div>

            {meta && meta.totalPages > 1 && (
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-sm text-slate-600">
                <span>
                  Page {meta.page} of {meta.totalPages}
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
