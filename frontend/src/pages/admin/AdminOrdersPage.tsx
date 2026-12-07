import { useCallback, useEffect, useMemo, useState } from 'react';
import { Package, RefreshCw, Search } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { Loader } from '../../components/common/Loader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useRealtime } from '../../hooks/useRealtime';
import { adminService } from '../../services/adminService';
import { handleApiError } from '../../services/api/apiErrorHandler';
import type { OrderResponse } from '../../types/order.types';
import { ORDER_STATUS_OPTIONS } from '../../utils/constants';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

export function AdminOrdersPage() {
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [search, setSearch] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await adminService.getOrders({
        orderStatus: orderStatus || undefined,
        paymentStatus: paymentStatus || undefined,
      });
      setOrders(
        [...data].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
      );
    } catch (err) {
      setError(handleApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, [orderStatus, paymentStatus]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  useRealtime('order-created', loadOrders);
  useRealtime('order-status-updated', loadOrders);
  useRealtime('payment-updated', loadOrders);
  useRealtime('delivery-updated', loadOrders);

  const filtered = useMemo(() => {
    if (!search.trim()) return orders;
    const q = search.trim();
    return orders.filter(
      (o) =>
        String(o.id).includes(q) ||
        String(o.customerId).includes(q) ||
        String(o.restaurantId).includes(q)
    );
  }, [orders, search]);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
              <Package className="h-6 w-6 text-brand-500" />
              Order Management
            </h1>
            <p className="text-sm text-slate-500">
              Monitor all platform orders across customers and restaurants.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadOrders()}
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
              placeholder="Search Order ID, Customer ID, or Restaurant ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <select
            value={orderStatus}
            onChange={(e) => setOrderStatus(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"
          >
            <option value="">All Order Statuses</option>
            {ORDER_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"
          >
            <option value="">All Payment Statuses</option>
            <option value="PENDING">PENDING</option>
            <option value="SUCCESS">SUCCESS</option>
            <option value="FAILED">FAILED</option>
          </select>
        </div>

        {isLoading ? (
          <Loader label="Loading orders..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadOrders} />
        ) : filtered.length === 0 ? (
          <EmptyState title="No orders found" description="Try adjusting your filters." />
        ) : (
          <div className="space-y-3">
            {filtered.map((o) => (
              <div
                key={o.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold text-slate-900">Order #{o.id}</span>
                    <StatusBadge status={o.orderStatus} />
                    <StatusBadge status={o.paymentStatus} />
                  </div>
                  <span className="font-extrabold text-slate-900 tabular-nums">
                    {formatCurrency(o.totalAmount)}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Customer #{o.customerId} • Restaurant #{o.restaurantId} •{' '}
                  {formatDateTime(o.createdAt)} • {o.deliveryAddress}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
