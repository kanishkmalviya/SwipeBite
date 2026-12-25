import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  IndianRupee,
  Package,
  RefreshCw,
  Store,
  Truck,
  Users,
  XCircle,
} from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { Button } from '../../components/common/Button';
import { ErrorState } from '../../components/common/ErrorState';
import { Loader } from '../../components/common/Loader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useRealtime } from '../../hooks/useRealtime';
import { adminService, type AdminUserResponse } from '../../services/adminService';
import { handleApiError } from '../../services/api/apiErrorHandler';
import type { OrderResponse } from '../../types/order.types';
import type { PaymentResponse } from '../../types/payment.types';
import type { RestaurantResponse } from '../../types/restaurant.types';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

export function AdminDashboardPage() {
  const [users, setUsers] = useState<AdminUserResponse[]>([]);
  const [restaurants, setRestaurants] = useState<RestaurantResponse[]>([]);
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [u, r, o, p] = await Promise.all([
        adminService.getUsers(),
        adminService.getRestaurants(),
        adminService.getOrders(),
        adminService.getPayments(),
      ]);
      setUsers(u);
      setRestaurants(r);
      setOrders(o);
      setPayments(p);
    } catch (err) {
      setError(handleApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useRealtime('order-created', loadDashboard);
  useRealtime('order-status-updated', loadDashboard);
  useRealtime('payment-updated', loadDashboard);
  useRealtime('delivery-updated', loadDashboard);

  const stats = useMemo(() => {
    const customers = users.filter((u) => u.role === 'CUSTOMER').length;
    const partners = users.filter((u) => u.role === 'DELIVERY_PARTNER').length;
    const completedOrders = orders.filter((o) =>
      ['DELIVERED', 'COMPLETED'].includes((o.orderStatus ?? '').toUpperCase())
    ).length;
    const cancelledOrders = orders.filter((o) => o.orderStatus === 'CANCELLED').length;
    const successfulPayments = payments.filter((p) => p.paymentStatus === 'SUCCESS');
    const totalRevenue = successfulPayments.reduce((sum, p) => sum + (p.amount ?? 0), 0);

    const statusCounts: Record<string, number> = {};
    orders.forEach((o) => {
      statusCounts[o.orderStatus] = (statusCounts[o.orderStatus] ?? 0) + 1;
    });

    return {
      customers,
      partners,
      totalRestaurants: restaurants.length,
      totalOrders: orders.length,
      completedOrders,
      cancelledOrders,
      successfulPaymentCount: successfulPayments.length,
      totalRevenue,
      statusCounts,
    };
  }, [users, restaurants, orders, payments]);

  const recentOrders = useMemo(
    () =>
      [...orders]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 5),
    [orders]
  );

  const recentTransactions = useMemo(
    () =>
      [...payments]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 5),
    [payments]
  );

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Admin Dashboard</h1>
            <p className="text-sm text-slate-500">
              Platform-wide overview backed by live microservice data.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadDashboard()}
            leftIcon={<RefreshCw className="h-4 w-4" />}
          >
            Refresh
          </Button>
        </div>

        {isLoading ? (
          <Loader label="Loading platform summary..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadDashboard} />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <SummaryCard icon={Users} label="Total Customers" value={String(stats.customers)} />
              <SummaryCard icon={Store} label="Total Restaurants" value={String(stats.totalRestaurants)} />
              <SummaryCard icon={Truck} label="Delivery Partners" value={String(stats.partners)} />
              <SummaryCard icon={Package} label="Total Orders" value={String(stats.totalOrders)} />
              <SummaryCard icon={CheckCircle2} label="Completed Orders" value={String(stats.completedOrders)} />
              <SummaryCard icon={XCircle} label="Cancelled Orders" value={String(stats.cancelledOrders)} />
              <SummaryCard icon={CreditCard} label="Successful Payments" value={String(stats.successfulPaymentCount)} />
              <SummaryCard icon={IndianRupee} label="Total Revenue" value={formatCurrency(stats.totalRevenue)} />
            </div>

            {/* Order Status Distribution */}
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card">
              <h2 className="mb-4 text-base font-extrabold text-slate-900">
                Order Status Distribution
              </h2>
              {Object.keys(stats.statusCounts).length === 0 ? (
                <p className="text-sm text-slate-500">No orders recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {Object.entries(stats.statusCounts).map(([status, count]) => {
                    const pct = stats.totalOrders > 0 ? Math.round((count / stats.totalOrders) * 100) : 0;
                    return (
                      <div key={status} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                          <span>{status}</span>
                          <span>
                            {count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-brand-500 transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Recent Orders & Recent Transactions */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card">
                <h2 className="mb-4 text-base font-extrabold text-slate-900">Recent Orders</h2>
                {recentOrders.length === 0 ? (
                  <p className="text-sm text-slate-500">No recent orders.</p>
                ) : (
                  <div className="space-y-3">
                    {recentOrders.map((o) => (
                      <div
                        key={o.id}
                        className="flex items-center justify-between rounded-2xl border border-slate-100 p-3"
                      >
                        <div>
                          <p className="text-sm font-bold text-slate-900">Order #{o.id}</p>
                          <p className="text-xs text-slate-500">
                            Customer #{o.customerId} • {formatDateTime(o.createdAt)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={o.orderStatus} />
                          <span className="text-sm font-extrabold text-slate-900 tabular-nums">
                            {formatCurrency(o.totalAmount)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card">
                <h2 className="mb-4 text-base font-extrabold text-slate-900">
                  Recent Transactions
                </h2>
                {recentTransactions.length === 0 ? (
                  <p className="text-sm text-slate-500">No recent transactions.</p>
                ) : (
                  <div className="space-y-3">
                    {recentTransactions.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded-2xl border border-slate-100 p-3"
                      >
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            Order #{p.orderId} ({p.paymentMethod})
                          </p>
                          <p className="text-xs text-slate-500">
                            {p.transactionId ?? 'Pending'} • {formatDateTime(p.createdAt)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={p.paymentStatus} />
                          <span className="text-sm font-extrabold text-slate-900 tabular-nums">
                            {formatCurrency(p.amount)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}

function SummaryCard({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Users;
  label: string;
  value: string;
}) {
  return (
    <div className="card-3d rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wide text-slate-500">{label}</span>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-3 text-2xl font-extrabold text-slate-900 tabular-nums">{value}</p>
    </div>
  );
}
