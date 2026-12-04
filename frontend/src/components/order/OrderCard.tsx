import { ArrowRight, Calendar, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { OrderResponse } from '../../types/order.types';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { Button } from '../common/Button';
import { StatusBadge } from '../common/StatusBadge';

interface OrderCardProps {
  order: OrderResponse;
}

export function OrderCard({ order }: OrderCardProps) {
  return (
    <article className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-card sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 className="text-base font-extrabold text-slate-900">
              Order #{order.id}
            </h3>
            <StatusBadge status={order.orderStatus} />
            <StatusBadge status={order.paymentStatus} />
          </div>
          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
            <Calendar className="h-3.5 w-3.5" />
            <span>{formatDateTime(order.createdAt)}</span>
            <span>•</span>
            <span>Restaurant #{order.restaurantId}</span>
          </p>
        </div>

        <div className="text-right">
          <p className="text-xs font-medium text-slate-500">Total Amount</p>
          <p className="text-lg font-extrabold text-slate-900 tabular-nums">
            {formatCurrency(order.totalAmount)}
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        {order.items.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between text-sm text-slate-700"
          >
            <span>
              <span className="font-semibold">{item.quantity}x</span> {item.foodName}
            </span>
            <span className="font-semibold tabular-nums">
              {formatCurrency(item.subtotal)}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
        <p className="flex items-center gap-1.5 text-xs text-slate-500 line-clamp-1 max-w-md">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="truncate">{order.deliveryAddress}</span>
        </p>

        <div className="flex items-center gap-2">
          {order.paymentStatus === 'PENDING' && order.orderStatus !== 'CANCELLED' && (
            <Link to={`/payment/${order.id}`}>
              <Button variant="primary" size="sm">
                Complete Payment
              </Button>
            </Link>
          )}
          <Link to={`/orders/${order.id}/track`}>
            <Button variant="outline" size="sm">
              Track
            </Button>
          </Link>
          <Link to={`/orders/${order.id}`}>
            <Button
              variant="ghost"
              size="sm"
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Details
            </Button>
          </Link>
        </div>
      </div>
    </article>
  );
}
