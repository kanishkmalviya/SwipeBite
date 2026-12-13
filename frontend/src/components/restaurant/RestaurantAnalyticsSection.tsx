import { useMemo, useState } from 'react';
import { BarChart3, Download, FileText, TrendingUp } from 'lucide-react';
import type { OrderResponse } from '../../types/order.types';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { Button } from '../common/Button';
import { StatusBadge } from '../common/StatusBadge';

type DateFilter = 'TODAY' | '7D' | '30D' | 'MONTH' | 'CUSTOM';

interface RestaurantAnalyticsSectionProps {
  orders: OrderResponse[];
  restaurantName?: string;
}

export function RestaurantAnalyticsSection({
  orders,
  restaurantName = 'Restaurant',
}: RestaurantAnalyticsSectionProps) {
  const [filter, setFilter] = useState<DateFilter>('30D');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const filteredOrders = useMemo(() => {
    const now = new Date();
    return orders.filter((o) => {
      const d = new Date(o.createdAt);
      if (filter === 'TODAY') return d.toDateString() === now.toDateString();
      if (filter === '7D') return now.getTime() - d.getTime() <= 7 * 86400000;
      if (filter === '30D') return now.getTime() - d.getTime() <= 30 * 86400000;
      if (filter === 'MONTH') {
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }
      if (filter === 'CUSTOM') {
        if (customStart && d < new Date(customStart)) return false;
        if (customEnd) {
          const end = new Date(customEnd);
          end.setHours(23, 59, 59, 999);
          if (d > end) return false;
        }
        return true;
      }
      return true;
    });
  }, [orders, filter, customStart, customEnd]);

  const metrics = useMemo(() => {
    const paidOrders = filteredOrders.filter(
      (o) =>
        o.orderStatus !== 'CANCELLED' &&
        (o.paymentStatus === 'SUCCESS' ||
          o.paymentStatus === 'COMPLETED' ||
          o.paymentStatus === 'PAID' ||
          o.orderStatus === 'DELIVERED')
    );
    const totalRevenue = paidOrders.reduce((s, o) => s + (o.totalAmount ?? 0), 0);
    const uniqueCustomers = new Set(filteredOrders.map((o) => o.customerId)).size;

    const now = new Date();
    const curMonth = now.getMonth();
    const curYear = now.getFullYear();
    const prevMonth = curMonth === 0 ? 11 : curMonth - 1;
    const prevYear = curMonth === 0 ? curYear - 1 : curYear;

    const currentMonthOrders = orders.filter((o) => {
      const d = new Date(o.createdAt);
      return d.getMonth() === curMonth && d.getFullYear() === curYear;
    });
    const prevMonthOrders = orders.filter((o) => {
      const d = new Date(o.createdAt);
      return d.getMonth() === prevMonth && d.getFullYear() === prevYear;
    });

    const curMonthRev = currentMonthOrders
      .filter((o) => o.orderStatus !== 'CANCELLED' && o.paymentStatus === 'SUCCESS')
      .reduce((s, o) => s + (o.totalAmount ?? 0), 0);
    const prevMonthRev = prevMonthOrders
      .filter((o) => o.orderStatus !== 'CANCELLED' && o.paymentStatus === 'SUCCESS')
      .reduce((s, o) => s + (o.totalAmount ?? 0), 0);

    const countBy = (statuses: string[]) =>
      filteredOrders.filter((o) => statuses.includes((o.orderStatus ?? '').toUpperCase())).length;

    return {
      totalRevenue,
      totalOrders: filteredOrders.length,
      completedOrders: countBy(['DELIVERED', 'COMPLETED']),
      cancelledOrders: countBy(['CANCELLED']),
      totalCustomers: uniqueCustomers,
      pendingOrders: countBy(['PENDING', 'PLACED']),
      acceptedOrders: countBy(['CONFIRMED']),
      preparingOrders: countBy(['PREPARING', 'PREPARED', 'READY']),
      outForDeliveryOrders: countBy(['PICKED_UP', 'OUT_FOR_DELIVERY']),
      curMonthCount: currentMonthOrders.length,
      prevMonthCount: prevMonthOrders.length,
      curMonthRev,
      prevMonthRev,
    };
  }, [filteredOrders, orders]);

  const downloadCsv = () => {
    const rows = [
      ['Order ID', 'Customer ID', 'Order Status', 'Payment Status', 'Total Amount', 'Created At'],
      ...filteredOrders.map((o) => [
        String(o.id),
        String(o.customerId),
        o.orderStatus,
        o.paymentStatus,
        String(o.totalAmount),
        o.createdAt,
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${restaurantName.toLowerCase().replace(/\s+/g, '-')}-order-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadPdf = () => {
    window.print();
  };

  return (
    <section
      id="analytics"
      className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card space-y-6"
    >
      {/* Header & Common Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <BarChart3 className="h-5 w-5 text-brand-500" />
            Restaurant Analytics &amp; Reports
          </h2>
          <p className="text-xs text-slate-500">
            Live synced overview, order breakdown, and downloadable reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ['TODAY', 'Today'],
              ['7D', 'Last 7 Days'],
              ['30D', 'Last 30 Days'],
              ['MONTH', 'This Month'],
              ['CUSTOM', 'Custom Range'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                filter === key
                  ? 'bg-brand-500 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filter === 'CUSTOM' && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-slate-50 p-3 text-xs">
          <label className="font-semibold text-slate-600">
            From:{' '}
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="ml-1 rounded-lg border border-slate-200 bg-white px-2 py-1"
            />
          </label>
          <label className="font-semibold text-slate-600">
            To:{' '}
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="ml-1 rounded-lg border border-slate-200 bg-white px-2 py-1"
            />
          </label>
        </div>
      )}

      {/* 1. Overview */}
      <div className="space-y-3">
        <h3 className="text-sm font-extrabold uppercase tracking-wide text-slate-500">
          1. Overview
        </h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <StatBox label="Total Revenue" value={formatCurrency(metrics.totalRevenue)} />
          <StatBox label="Total Orders" value={String(metrics.totalOrders)} />
          <StatBox label="Completed Orders" value={String(metrics.completedOrders)} />
          <StatBox label="Cancelled Orders" value={String(metrics.cancelledOrders)} />
          <StatBox label="Total Customers" value={String(metrics.totalCustomers)} />
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50 p-3.5">
            <p className="flex items-center gap-1 text-[11px] font-bold uppercase text-slate-500">
              <TrendingUp className="h-3.5 w-3.5 text-brand-500" />
              Month vs Prev
            </p>
            <p className="mt-1 text-sm font-extrabold text-slate-900">
              {metrics.curMonthCount} vs {metrics.prevMonthCount} orders
            </p>
            <p className="text-[11px] font-semibold text-slate-500">
              {formatCurrency(metrics.curMonthRev)} vs {formatCurrency(metrics.prevMonthRev)}
            </p>
          </div>
        </div>
      </div>

      {/* 2. Order Analytics */}
      <div className="space-y-3">
        <h3 className="text-sm font-extrabold uppercase tracking-wide text-slate-500">
          2. Order Analytics
        </h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          <StatBox label="Total" value={String(metrics.totalOrders)} />
          <StatBox label="Pending" value={String(metrics.pendingOrders)} />
          <StatBox label="Accepted" value={String(metrics.acceptedOrders)} />
          <StatBox label="Preparing" value={String(metrics.preparingOrders)} />
          <StatBox label="Out for Delivery" value={String(metrics.outForDeliveryOrders)} />
          <StatBox label="Delivered" value={String(metrics.completedOrders)} />
          <StatBox label="Cancelled" value={String(metrics.cancelledOrders)} />
        </div>
      </div>

      {/* 3. Reports */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-extrabold uppercase tracking-wide text-slate-500">
            3. Order Report ({filteredOrders.length})
          </h3>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={downloadCsv}
              leftIcon={<Download className="h-4 w-4" />}
            >
              Download CSV
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={downloadPdf}
              leftIcon={<FileText className="h-4 w-4" />}
            >
              Download PDF
            </Button>
          </div>
        </div>

        {filteredOrders.length === 0 ? (
          <p className="text-sm text-slate-500">No orders in the selected date range.</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50 font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2.5">Order</th>
                  <th className="px-3 py-2.5">Customer</th>
                  <th className="px-3 py-2.5">Order Status</th>
                  <th className="px-3 py-2.5">Payment</th>
                  <th className="px-3 py-2.5">Amount</th>
                  <th className="px-3 py-2.5">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.slice(0, 20).map((o) => (
                  <tr key={o.id}>
                    <td className="px-3 py-2.5 font-bold text-slate-900">#{o.id}</td>
                    <td className="px-3 py-2.5 text-slate-600">#{o.customerId}</td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={o.orderStatus} />
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge
                        status={
                          (o.orderStatus === 'DELIVERED' || o.orderStatus === 'COMPLETED') &&
                          (!o.paymentStatus || o.paymentStatus === 'PENDING')
                            ? 'COMPLETED'
                            : o.paymentStatus
                        }
                      />
                    </td>
                    <td className="px-3 py-2.5 font-bold text-slate-900 tabular-nums">
                      {formatCurrency(o.totalAmount)}
                    </td>
                    <td className="px-3 py-2.5 text-slate-500">
                      {formatDateTime(o.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-slate-50 p-3.5">
      <p className="text-[11px] font-bold uppercase text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-extrabold text-slate-900 tabular-nums">{value}</p>
    </div>
  );
}
