import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import type { PaymentResponse } from '../../types/payment.types';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { StatusBadge } from '../common/StatusBadge';

interface PaymentStatusCardProps {
  payment: PaymentResponse;
}

export function PaymentStatusCard({ payment }: PaymentStatusCardProps) {
  const status = payment.paymentStatus.toUpperCase();

  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card">
      <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          {status === 'SUCCESS' || status === 'COMPLETED' ? (
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-6 w-6" />
            </div>
          ) : status === 'FAILED' ? (
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <XCircle className="h-6 w-6" />
            </div>
          ) : (
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <Clock className="h-6 w-6" />
            </div>
          )}
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              Payment #{payment.id}
            </h3>
            <p className="text-xs text-slate-500">Order #{payment.orderId}</p>
          </div>
        </div>
        <StatusBadge status={payment.paymentStatus} />
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs text-slate-500">Amount</dt>
          <dd className="font-bold text-slate-900 tabular-nums">
            {formatCurrency(payment.amount)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Method</dt>
          <dd className="font-semibold text-slate-800">{payment.paymentMethod}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Transaction Reference</dt>
          <dd className="font-mono text-xs text-slate-700 break-all">
            {payment.transactionId || 'Pending confirmation'}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Updated</dt>
          <dd className="text-slate-700">{formatDateTime(payment.updatedAt)}</dd>
        </div>
      </dl>
    </div>
  );
}
