import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, CreditCard, RefreshCw, ShieldAlert, XCircle } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { ErrorState } from '../components/common/ErrorState';
import { Loader } from '../components/common/Loader';
import { StatusBadge } from '../components/common/StatusBadge';
import { PaymentMethodSelector } from '../components/payment/PaymentMethodSelector';
import { PaymentStatusCard } from '../components/payment/PaymentStatusCard';
import { useApp } from '../context/AppContext';
import { useAuth } from '../hooks/useAuth';
import { handleApiError } from '../services/api/apiErrorHandler';
import { orderService } from '../services/orderService';
import { paymentService } from '../services/paymentService';
import type { OrderResponse } from '../types/order.types';
import type {
  PaymentResponse,
  PaymentStatusUpdateValue,
} from '../types/payment.types';
import { formatCurrency } from '../utils/formatters';

export function PaymentPage() {
  const { orderId: orderIdParam } = useParams<{ orderId: string }>();
  const orderId = Number(orderIdParam);
  const { session } = useAuth();
  const { showToast } = useApp();
  const navigate = useNavigate();

  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [payment, setPayment] = useState<PaymentResponse | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<string>('UPI');
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadPaymentContext = useCallback(async () => {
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

      try {
        const existingPayment = await paymentService.getPaymentByOrderId(orderId);
        setPayment(existingPayment);
        setSelectedMethod(existingPayment.paymentMethod);
      } catch (paymentErr) {
        const parsed = handleApiError(paymentErr);
        if (parsed.status === 404) {
          setPayment(null);
        } else {
          setActionError(parsed.message);
        }
      }
    } catch (err) {
      setError(handleApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void loadPaymentContext();
  }, [loadPaymentContext]);

  const handleInitiatePayment = async () => {
    if (!order || !session?.userId || isProcessing) return;
    setIsProcessing(true);
    setActionError(null);

    try {
      const created = await paymentService.createPayment({
        orderId: order.id,
        customerId: session.userId,
        amount: order.totalAmount,
        paymentMethod: selectedMethod,
      });
      setPayment(created);
      showToast(
        'Payment initiated',
        'info',
        'Confirm payment status below to complete your transaction.'
      );
    } catch (err) {
      setActionError(handleApiError(err).message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUpdatePaymentStatus = async (status: PaymentStatusUpdateValue) => {
    if (!payment || isProcessing) return;
    setIsProcessing(true);
    setActionError(null);

    try {
      const updated = await paymentService.updatePaymentStatus(payment.id, status);
      setPayment(updated);

      if (updated.paymentStatus === 'SUCCESS') {
        showToast('Payment Successful!', 'success', 'Transaction Confirmed.');
        navigate(`/orders/${order.id}/success`, { replace: true });
      } else {
        showToast('Transaction Failed', 'error');
      }
    } catch (err) {
      setActionError(handleApiError(err).message);
    } finally {
      setIsProcessing(false);
    }
  };

  if (isLoading) {
    return <Loader fullPage label="Loading order & payment details..." />;
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <ErrorState
          title="Could not load payment screen"
          message={error ?? 'Order not found.'}
          onRetry={loadPaymentContext}
        />
      </div>
    );
  }

 const isAlreadyPaid =
  payment?.paymentStatus === 'SUCCESS' ||
  payment?.paymentStatus === 'COMPLETED' ||
  order.paymentStatus === 'SUCCESS';
  const isOrderCancelled = order.orderStatus === 'CANCELLED';

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            <CreditCard className="h-7 w-7 text-brand-500" />
            Payment for Order #{order.id}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Total payable:{' '}
            <strong className="text-slate-900 tabular-nums">
              {formatCurrency(order.totalAmount)}
            </strong>
          </p>
        </div>
        <StatusBadge status={payment?.paymentStatus ?? order.paymentStatus} />
      </div>

      {actionError && (
        <div
          className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
          role="alert"
        >
          {actionError}
        </div>
      )}

      {isOrderCancelled ? (
        <div className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-center">
          <p className="text-base font-bold text-rose-800">
            Order #{order.id} has been cancelled and cannot be paid.
          </p>
          <div className="mt-4">
            <Link to="/orders">
              <Button variant="outline" size="sm">
                Back to My Orders
              </Button>
            </Link>
          </div>
        </div>
      ) : isAlreadyPaid && payment ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800">
            Transaction Confirmed
          </div>
          <PaymentStatusCard payment={payment} />
          <div className="flex flex-wrap gap-3">
            <Link to={`/orders/${order.id}/success`}>
              <Button variant="success">View Confirmation</Button>
            </Link>
            <Link to={`/orders/${order.id}/track`}>
              <Button variant="outline">Track Delivery</Button>
            </Link>
          </div>
        </div>
      ) : !payment ? (
        /* Step 1: Initiate Payment */
        <div className="space-y-6 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card sm:p-8">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Select Payment Method
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Choose how you want to pay for Order #{order.id}. No card numbers or CVV
              are stored in your browser.
            </p>
          </div>

          <PaymentMethodSelector
            selectedMethod={selectedMethod}
            onSelect={setSelectedMethod}
            disabled={isProcessing}
          />

          <div className="rounded-2xl bg-surface-sand p-4 flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-700">
              Amount to Initiate
            </span>
            <span className="text-xl font-extrabold text-slate-900 tabular-nums">
              {formatCurrency(order.totalAmount)}
            </span>
          </div>

          <Button
            variant="primary"
            size="lg"
            fullWidth
            isLoading={isProcessing}
            onClick={() => void handleInitiatePayment()}
          >
            Initiate Payment ({selectedMethod})
          </Button>
        </div>
      ) : (
        /* Step 2: Payment Pending or Failed -> Confirm or Retry */
        <div className="space-y-6">
          <PaymentStatusCard payment={payment} />

          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card space-y-4">
            <div className="flex items-start gap-3 rounded-2xl bg-amber-50 p-4 text-xs text-amber-800">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                The SwipeBite backend records payment completion via explicit status
                confirmation (<code>SUCCESS</code> or <code>FAILED</code>). Payment is
                never marked successful until confirmed by the payment service.
              </span>
            </div>

            {payment.paymentStatus === 'FAILED' ? (
              <div className="space-y-3">
                <p className="text-sm font-bold text-rose-700">
                  Transaction Failed — The previous payment attempt failed. You can retry confirming this
                  payment now.
                </p>
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  isLoading={isProcessing}
                  leftIcon={<RefreshCw className="h-4 w-4" />}
                  onClick={() => void handleUpdatePaymentStatus('SUCCESS')}
                >
                  Retry &amp; Confirm Payment
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Button
                  variant="success"
                  size="lg"
                  isLoading={isProcessing}
                  leftIcon={<CheckCircle2 className="h-5 w-5" />}
                  onClick={() => void handleUpdatePaymentStatus('SUCCESS')}
                >
                  Confirm Payment Success
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  disabled={isProcessing}
                  leftIcon={<XCircle className="h-5 w-5 text-rose-500" />}
                  onClick={() => void handleUpdatePaymentStatus('FAILED')}
                >
                  Mark Payment Failed
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
