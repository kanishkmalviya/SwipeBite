import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CreditCard,
  MapPin,
  Store,
  Truck,
  XCircle,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { ErrorState } from '../components/common/ErrorState';
import { Loader } from '../components/common/Loader';
import { StatusBadge } from '../components/common/StatusBadge';
import { PaymentStatusCard } from '../components/payment/PaymentStatusCard';
import { useApp } from '../context/AppContext';
import { handleApiError } from '../services/api/apiErrorHandler';
import { orderService } from '../services/orderService';
import { paymentService } from '../services/paymentService';
import { restaurantService } from '../services/restaurantService';
import type { OrderResponse } from '../types/order.types';
import type { PaymentResponse } from '../types/payment.types';
import type { RestaurantResponse } from '../types/restaurant.types';
import { formatCurrency, formatDateTime } from '../utils/formatters';

export function OrderDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const orderId = Number(id);
  const navigate = useNavigate();
  const { showToast } = useApp();

  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [restaurant, setRestaurant] = useState<RestaurantResponse | null>(null);
  const [payment, setPayment] = useState<PaymentResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCancelling, setIsCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOrder = useCallback(async () => {
    if (!Number.isFinite(orderId) || orderId <= 0) {
      setError('Invalid order ID.');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const orderData = await orderService.getOrderById(orderId);
      setOrder(orderData);

      const [restRes, payRes] = await Promise.allSettled([
        restaurantService.getRestaurantById(orderData.restaurantId),
        paymentService.getPaymentByOrderId(orderData.id),
      ]);

      if (restRes.status === 'fulfilled') setRestaurant(restRes.value);
      if (payRes.status === 'fulfilled') setPayment(payRes.value);
    } catch (err) {
      setError(handleApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  const handleCancelOrder = async () => {
    if (!order || isCancelling) return;
    setIsCancelling(true);
    try {
      await orderService.cancelOrder(order.id);
      showToast(`Order #${order.id} cancelled`, 'info');
      await loadOrder();
    } catch (err) {
      showToast('Could not cancel order', 'error', handleApiError(err).message);
    } finally {
      setIsCancelling(false);
    }
  };

  if (isLoading) {
    return <Loader fullPage label="Loading order details..." />;
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <ErrorState
          title="Could not load order"
          message={error ?? 'Order not found.'}
          onRetry={loadOrder}
        />
      </div>
    );
  }

  const isPlacedOrder = [
    'PREPARING',
    'PREPARED',
    'READY',
    'PICKED_UP',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
  ].includes((order.orderStatus ?? '').toUpperCase());

  const canCancel =
    !isPlacedOrder && order.orderStatus !== 'CANCELLED';

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/orders')}
          leftIcon={<ArrowLeft className="h-4 w-4" />}
        >
          Back to My Orders
        </Button>

        <div className="flex flex-wrap items-center gap-2.5">
          {order.paymentStatus === 'PENDING' && order.orderStatus !== 'CANCELLED' && (
            <Link to={`/payment/${order.id}`}>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<CreditCard className="h-4 w-4" />}
              >
                Pay Now
              </Button>
            </Link>
          )}
          <Link to={`/orders/${order.id}/track`}>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Truck className="h-4 w-4" />}
            >
              Track Delivery
            </Button>
          </Link>
          {canCancel && (
            <Button
              variant="danger"
              size="sm"
              isLoading={isCancelling}
              onClick={() => void handleCancelOrder()}
              leftIcon={<XCircle className="h-4 w-4" />}
            >
              Cancel Order
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-6">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-extrabold text-slate-900">
                  Order #{order.id}
                </h1>
                <StatusBadge status={order.orderStatus} />
                <StatusBadge status={order.paymentStatus} />
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                <Calendar className="h-3.5 w-3.5" />
                <span>Placed {formatDateTime(order.createdAt)}</span>
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">Total</p>
              <p className="text-2xl font-extrabold text-brand-600 tabular-nums">
                {formatCurrency(order.totalAmount)}
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-surface-sand/60 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                <Store className="h-3.5 w-3.5 text-brand-500" />
                Restaurant
              </p>
              <p className="mt-1.5 text-sm font-bold text-slate-900">
                {restaurant?.restaurantName ?? `Restaurant #${order.restaurantId}`}
              </p>
              {restaurant?.cuisineType && (
                <p className="text-xs text-slate-500">{restaurant.cuisineType}</p>
              )}
            </div>

            <div className="rounded-2xl bg-surface-sand/60 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                <MapPin className="h-3.5 w-3.5 text-emerald-500" />
                Delivery Address
              </p>
              <p className="mt-1.5 text-sm text-slate-800">{order.deliveryAddress}</p>
            </div>
          </div>

          <div className="mt-6">
            <h2 className="text-base font-extrabold text-slate-900">Ordered Items</h2>
            <div className="mt-3 divide-y divide-slate-100 rounded-2xl border border-slate-100">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-bold text-slate-900">{item.foodName}</p>
                    <p className="text-xs text-slate-500">
                      {item.quantity} × {formatCurrency(item.price)}
                    </p>
                  </div>
                  <span className="font-bold text-slate-900 tabular-nums">
                    {formatCurrency(item.subtotal)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {payment && <PaymentStatusCard payment={payment} />}
      </div>
    </div>
  );
}
