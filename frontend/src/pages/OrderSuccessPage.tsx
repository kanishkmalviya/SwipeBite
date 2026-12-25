import { useEffect, useState } from 'react';
import { CheckCircle2, Package, Truck } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { ErrorState } from '../components/common/ErrorState';
import { Loader } from '../components/common/Loader';
import { PaymentStatusCard } from '../components/payment/PaymentStatusCard';
import { handleApiError } from '../services/api/apiErrorHandler';
import { orderService } from '../services/orderService';
import { paymentService } from '../services/paymentService';
import type { OrderResponse } from '../types/order.types';
import type { PaymentResponse } from '../types/payment.types';
import { formatCurrency } from '../utils/formatters';

export function OrderSuccessPage() {
  const { orderId: orderIdParam } = useParams<{ orderId: string }>();
  const orderId = Number(orderIdParam);

  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [payment, setPayment] = useState<PaymentResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!Number.isFinite(orderId) || orderId <= 0) {
        if (active) {
          setError('Invalid order ID.');
          setIsLoading(false);
        }
        return;
      }
      try {
        const [orderData, paymentData] = await Promise.all([
          orderService.getOrderById(orderId),
          paymentService.getPaymentByOrderId(orderId).catch(() => null),
        ]);
        if (active) {
          setOrder(orderData);
          setPayment(paymentData);
        }
      } catch (err) {
        if (active) setError(handleApiError(err).message);
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [orderId]);

  if (isLoading) {
    return <Loader fullPage label="Verifying order confirmation..." />;
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <ErrorState message={error ?? 'Order not found.'} />
      </div>
    );
  }

  const confirmedPaid =
    payment?.paymentStatus === 'SUCCESS' || order.paymentStatus === 'SUCCESS';

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="card-3d rounded-3xl border border-slate-200/80 bg-white p-8 text-center shadow-card">
        <div
          className={`success-pop mx-auto flex h-16 w-16 items-center justify-center rounded-3xl shadow-sm ${
            confirmedPaid
              ? 'bg-emerald-50 text-emerald-600'
              : 'bg-amber-50 text-amber-600'
          }`}
        >
          <CheckCircle2 className="h-9 w-9" />
        </div>

        <h1 className="mt-5 text-2xl font-extrabold text-slate-900 sm:text-3xl">
          {confirmedPaid ? 'Everything was successfully completed!' : `Order #${order.id} Placed`}
        </h1>
        <p className="mt-2 text-sm text-emerald-700 font-semibold">
          {confirmedPaid
            ? `Order #${order.id} (${formatCurrency(order.totalAmount)}) is confirmed and paid.`
            : `Order #${order.id} has been placed (${payment?.paymentStatus ?? order.paymentStatus}).`}
        </p>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link to={`/orders/${order.id}/track`}>
            <Button variant="primary" leftIcon={<Truck className="h-4 w-4" />}>
              Track Delivery
            </Button>
          </Link>
          <Link to={`/orders/${order.id}`}>
            <Button variant="outline" leftIcon={<Package className="h-4 w-4" />}>
              View Order Details
            </Button>
          </Link>
        </div>
      </div>

      {payment && (
        <div className="mt-6">
          <PaymentStatusCard payment={payment} />
        </div>
      )}
    </div>
  );
}
