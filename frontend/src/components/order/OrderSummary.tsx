import type { CartItem } from '../../types/order.types';
import { formatCurrency } from '../../utils/formatters';

interface OrderSummaryProps {
  items: CartItem[];
  subtotal: number;
  restaurantId: number | null;
}

export function OrderSummary({ items, subtotal, restaurantId }: OrderSummaryProps) {
  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card">
      <h2 className="text-lg font-extrabold text-slate-900">Order Summary</h2>
      {restaurantId !== null && (
        <p className="mt-1 text-xs font-medium text-slate-500">
          Fulfilled by Restaurant #{restaurantId}
        </p>
      )}

      <div className="mt-5 space-y-3 border-b border-slate-100 pb-4">
        {items.map((item) => (
          <div
            key={item.food.id}
            className="flex items-center justify-between gap-3 text-sm"
          >
            <div className="min-w-0">
              <p className="truncate font-semibold text-slate-800">
                {item.food.foodName}
              </p>
              <p className="text-xs text-slate-500">
                {item.quantity} × {formatCurrency(item.food.price)}
              </p>
            </div>
            <span className="shrink-0 font-bold text-slate-900 tabular-nums">
              {formatCurrency(item.food.price * item.quantity)}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between">
        <span className="text-base font-bold text-slate-900">Order Total</span>
        <span className="text-xl font-extrabold text-brand-600 tabular-nums">
          {formatCurrency(subtotal)}
        </span>
      </div>
      <p className="mt-2 text-xs text-slate-400">
        Final total is verified and calculated server-side by the order service.
      </p>
    </div>
  );
}
