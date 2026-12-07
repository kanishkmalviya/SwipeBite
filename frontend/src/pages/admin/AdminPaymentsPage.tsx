import { useCallback, useEffect, useMemo, useState } from 'react';
import { CreditCard, RefreshCw, Search } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { Loader } from '../../components/common/Loader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useRealtime } from '../../hooks/useRealtime';
import { adminService } from '../../services/adminService';
import { handleApiError } from '../../services/api/apiErrorHandler';
import type { PaymentResponse } from '../../types/payment.types';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

export function AdminPaymentsPage() {
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPayments = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await adminService.getPayments({
        paymentStatus: statusFilter || undefined,
      });
      setPayments(
        [...data].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
      );
    } catch (err) {
      setError(handleApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  useRealtime('payment-updated', loadPayments);

  const filtered = useMemo(() => {
    if (!search.trim()) return payments;
    const q = search.trim().toLowerCase();
    return payments.filter(
      (p) =>
        String(p.orderId).includes(q) ||
        (p.transactionId && p.transactionId.toLowerCase().includes(q))
    );
  }, [payments, search]);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
              <CreditCard className="h-6 w-6 text-brand-500" />
              Payment Management
            </h1>
            <p className="text-sm text-slate-500">
              Monitor payment transactions, methods, and statuses.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadPayments()}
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
              placeholder="Search Transaction ID or Order ID..."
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
            <option value="SUCCESS">SUCCESS</option>
            <option value="PENDING">PENDING</option>
            <option value="FAILED">FAILED</option>
          </select>
        </div>

        {isLoading ? (
          <Loader label="Loading payments..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadPayments} />
        ) : filtered.length === 0 ? (
          <EmptyState title="No payments found" description="Try adjusting your filters." />
        ) : (
          <div className="overflow-x-auto rounded-3xl border border-slate-200/80 bg-white shadow-card">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Transaction ID</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      Order #{p.orderId}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {p.transactionId ?? 'Pending confirmation'}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{p.paymentMethod}</td>
                    <td className="px-4 py-3 font-extrabold text-slate-900 tabular-nums">
                      {formatCurrency(p.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={p.paymentStatus} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {formatDateTime(p.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
