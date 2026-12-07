import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Search, Truck } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { Loader } from '../../components/common/Loader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useRealtime } from '../../hooks/useRealtime';
import { adminService } from '../../services/adminService';
import { handleApiError } from '../../services/api/apiErrorHandler';
import type { DeliveryResponse } from '../../types/delivery.types';
import { DELIVERY_STATUS_STEPS } from '../../utils/constants';
import { formatDateTime } from '../../utils/formatters';

export function AdminDeliveriesPage() {
  const [deliveries, setDeliveries] = useState<DeliveryResponse[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDeliveries = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await adminService.getDeliveries({
        deliveryStatus: statusFilter || undefined,
      });
      setDeliveries(
        [...data].sort(
          (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        )
      );
    } catch (err) {
      setError(handleApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadDeliveries();
  }, [loadDeliveries]);

  useRealtime('delivery-updated', loadDeliveries);
  useRealtime('order-ready', loadDeliveries);

  const filtered = useMemo(() => {
    if (!search.trim()) return deliveries;
    const q = search.trim();
    return deliveries.filter(
      (d) =>
        String(d.orderId).includes(q) ||
        (d.deliveryPartnerId != null && String(d.deliveryPartnerId).includes(q))
    );
  }, [deliveries, search]);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
              <Truck className="h-6 w-6 text-brand-500" />
              Delivery Management
            </h1>
            <p className="text-sm text-slate-500">
              Monitor delivery partner assignments and real-time fulfillment.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadDeliveries()}
            leftIcon={<RefreshCw className="h-4 w-4" />}
          >
            Refresh
          </Button>
        </div>

        <div className="flex flex-wrap gap-3 rounded-2xl border border-slate-200/80 bg-white p-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search Order ID or Partner ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"
          >
            <option value="">All Statuses</option>
            {DELIVERY_STATUS_STEPS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {isLoading ? (
          <Loader label="Loading deliveries..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadDeliveries} />
        ) : filtered.length === 0 ? (
          <EmptyState title="No deliveries found" description="Try adjusting your filters." />
        ) : (
          <div className="space-y-3">
            {filtered.map((d) => (
              <div
                key={d.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-slate-900">
                      Delivery #{d.id} (Order #{d.orderId})
                    </span>
                    <StatusBadge status={d.deliveryStatus} />
                  </div>
                  <span className="text-xs font-semibold text-slate-600">
                    {d.deliveryPartnerId
                      ? `Partner #${d.deliveryPartnerId}`
                      : 'Unassigned'}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Customer #{d.customerId} • {d.deliveryAddress} • Updated{' '}
                  {formatDateTime(d.updatedAt)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
