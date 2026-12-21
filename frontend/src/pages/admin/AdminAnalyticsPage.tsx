import { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, Download, RefreshCw } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AdminAnalyticsAssistant } from '../../components/ai/AdminAnalyticsAssistant';
import { Button } from '../../components/common/Button';
import { ErrorState } from '../../components/common/ErrorState';
import { Loader } from '../../components/common/Loader';
import { useRealtime } from '../../hooks/useRealtime';
import { adminService, type AdminUserResponse } from '../../services/adminService';
import { handleApiError } from '../../services/api/apiErrorHandler';
import type { DeliveryResponse } from '../../types/delivery.types';
import type { OrderResponse } from '../../types/order.types';
import type { PaymentResponse } from '../../types/payment.types';
import type { RestaurantResponse } from '../../types/restaurant.types';
import { formatCurrency } from '../../utils/formatters';

type DateRange = 'ALL' | 'TODAY' | '7D' | '30D' | 'MONTH';

export function AdminAnalyticsPage() {
  const [range, setRange] = useState<DateRange>('ALL');
  const [users, setUsers] = useState<AdminUserResponse[]>([]);
  const [restaurants, setRestaurants] = useState<RestaurantResponse[]>([]);
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [deliveries, setDeliveries] = useState<DeliveryResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [u, r, o, p, d] = await Promise.all([
        adminService.getUsers(),
        adminService.getRestaurants(),
        adminService.getOrders(),
        adminService.getPayments(),
        adminService.getDeliveries(),
      ]);
      setUsers(u);
      setRestaurants(r);
      setOrders(o);
      setPayments(p);
      setDeliveries(d);
    } catch (err) {
      setError(handleApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useRealtime('order-created', loadAll);
  useRealtime('order-status-updated', loadAll);
  useRealtime('payment-updated', loadAll);
  useRealtime('delivery-updated', loadAll);

  const inRange = useCallback(
    (iso: string) => {
      if (range === 'ALL') return true;
      const date = new Date(iso);
      const now = new Date();
      if (range === 'TODAY') {
        return date.toDateString() === now.toDateString();
      }
      if (range === '7D') {
        return now.getTime() - date.getTime() <= 7 * 86400000;
      }
      if (range === '30D') {
        return now.getTime() - date.getTime() <= 30 * 86400000;
      }
      return (
        date.getMonth() === now.getMonth() &&
        date.getFullYear() === now.getFullYear()
      );
    },
    [range]
  );

  const report = useMemo(() => {
    const fOrders = orders.filter((o) => inRange(o.createdAt));
    const fPayments = payments.filter((p) => inRange(p.createdAt));
    const fDeliveries = deliveries.filter((d) => inRange(d.createdAt));

    const successPayments = fPayments.filter((p) => p.paymentStatus === 'SUCCESS');
    const failedPayments = fPayments.filter((p) => p.paymentStatus === 'FAILED');
    const revenue = successPayments.reduce((s, p) => s + (p.amount ?? 0), 0);

    return {
      totalOrders: fOrders.length,
      completedOrders: fOrders.filter((o) => o.orderStatus === 'DELIVERED').length,
      cancelledOrders: fOrders.filter((o) => o.orderStatus === 'CANCELLED').length,
      revenue,
      successPaymentsCount: successPayments.length,
      failedPaymentsCount: failedPayments.length,
      totalRestaurants: restaurants.length,
      activeRestaurants: restaurants.filter((r) =>
        ['APPROVED', 'ACTIVE'].includes(r.status)
      ).length,
      totalCustomers: users.filter((u) => u.role === 'CUSTOMER').length,
      totalDeliveries: fDeliveries.length,
      completedDeliveries: fDeliveries.filter((d) => d.deliveryStatus === 'DELIVERED').length,
    };
  }, [orders, payments, deliveries, restaurants, users, inRange]);

  const exportCsv = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Date Range', range],
      ['Total Orders', String(report.totalOrders)],
      ['Completed Orders', String(report.completedOrders)],
      ['Cancelled Orders', String(report.cancelledOrders)],
      ['Total Revenue', String(report.revenue)],
      ['Successful Payments', String(report.successPaymentsCount)],
      ['Failed Payments', String(report.failedPaymentsCount)],
      ['Total Restaurants', String(report.totalRestaurants)],
      ['Active Restaurants', String(report.activeRestaurants)],
      ['Total Customers', String(report.totalCustomers)],
      ['Total Deliveries', String(report.totalDeliveries)],
      ['Completed Deliveries', String(report.completedDeliveries)],
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `swipebite-analytics-${range.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
              <BarChart3 className="h-6 w-6 text-brand-500" />
              Reports &amp; Analytics
            </h1>
            <p className="text-sm text-slate-500">
              Real-time database reports across orders, revenue, restaurants, and deliveries.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={range}
              onChange={(e) => setRange(e.target.value as DateRange)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold"
            >
              <option value="ALL">All Time</option>
              <option value="TODAY">Today</option>
              <option value="7D">Last 7 Days</option>
              <option value="30D">Last 30 Days</option>
              <option value="MONTH">This Month</option>
            </select>
            <Button
              variant="outline"
              size="sm"
              onClick={exportCsv}
              leftIcon={<Download className="h-4 w-4" />}
            >
              Export CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadAll()}
              leftIcon={<RefreshCw className="h-4 w-4" />}
            >
              Refresh
            </Button>
          </div>
        </div>

        <AdminAnalyticsAssistant />

        {isLoading ? (
          <Loader label="Generating reports..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadAll} />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <ReportCard
              title="Order Reports"
              items={[
                ['Total Orders', String(report.totalOrders)],
                ['Completed', String(report.completedOrders)],
                ['Cancelled', String(report.cancelledOrders)],
              ]}
            />
            <ReportCard
              title="Revenue Reports"
              items={[
                ['Gross Revenue', formatCurrency(report.revenue)],
                ['Successful Payments', String(report.successPaymentsCount)],
                ['Failed Payments', String(report.failedPaymentsCount)],
              ]}
            />
            <ReportCard
              title="Restaurant & Customer Reports"
              items={[
                ['Total Restaurants', String(report.totalRestaurants)],
                ['Active Restaurants', String(report.activeRestaurants)],
                ['Total Customers', String(report.totalCustomers)],
              ]}
            />
            <ReportCard
              title="Delivery Reports"
              items={[
                ['Total Deliveries', String(report.totalDeliveries)],
                ['Completed Deliveries', String(report.completedDeliveries)],
              ]}
            />
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

function ReportCard({ title, items }: { title: string; items: [string, string][] }) {
  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-card space-y-3">
      <h2 className="text-base font-extrabold text-slate-900">{title}</h2>
      <div className="space-y-2">
        {items.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between text-sm">
            <span className="text-slate-500">{k}</span>
            <span className="font-extrabold text-slate-900 tabular-nums">{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
