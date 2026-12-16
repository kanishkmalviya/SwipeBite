import { useCallback, useEffect, useState } from 'react';
import { CreditCard, RefreshCw, ShieldAlert } from 'lucide-react';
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
import type { PaymentResponse } from '../types/payment.types';
import { formatCurrency } from '../utils/formatters';

interface RazorpayHandlerResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayFailedResponse {
  error?: {
    description?: string;
    reason?: string;
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, cb: (response: RazorpayFailedResponse) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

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

  const handleRazorpayCheckout = async () => {
    if (!order || !session?.userId || isProcessing) return;

    if (!window.Razorpay) {
      setActionError('Razorpay Checkout SDK failed to load. Please refresh the page.');
      return;
    }

    setIsProcessing(true);
    setActionError(null);

    try {
      const rzpOrder = await paymentService.createRazorpayOrder({
        orderId: order.id,
        customerId: session.userId,
        amount: order.totalAmount,
        paymentMethod: selectedMethod,
      });

      // Refresh payment record in state
      try {
        const currentPayment = await paymentService.getPaymentByOrderId(order.id);
        setPayment(currentPayment);
      } catch {
        // Non-blocking
      }

      const options: Record<string, unknown> = {
        key: rzpOrder.razorpayKeyId,
        amount: rzpOrder.amountInPaise,
        currency: rzpOrder.currency,
        name: 'SwipeBite',
        description: `Order #${order.id}`,
        order_id: rzpOrder.razorpayOrderId,
        handler: async (response: RazorpayHandlerResponse) => {
          setIsProcessing(true);
          setActionError(null);
          try {
            const verified = await paymentService.verifyRazorpayPayment({
              orderId: order.id,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            setPayment(verified);
            showToast('Payment Successful!', 'success', 'Transaction Verified & Confirmed.');
            navigate(`/orders/${orderId}/success`, { replace: true });
          } catch (verifyErr) {
            setActionError(handleApiError(verifyErr).message);
            showToast('Payment Verification Failed', 'error');
          } finally {
            setIsProcessing(false);
          }
        },
        modal: {
          ondismiss: () => {
            setIsProcessing(false);
          },
        },
        theme: {
          color: '#f97316',
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', async (resp: RazorpayFailedResponse) => {
        const reason = resp.error?.description ?? resp.error?.reason ?? 'Payment failed';
        try {
          const failedPayment = await paymentService.recordRazorpayFailure({
            orderId: order.id,
            razorpayOrderId: rzpOrder.razorpayOrderId,
            reason,
          });
          setPayment(failedPayment);
        } catch {
          // Ignore secondary failure
        }
        setActionError(reason);
        showToast('Transaction Failed', 'error', reason);
        setIsProcessing(false);
      });

      rzp.open();
    } catch (err) {
      setActionError(handleApiError(err).message);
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
            onClick={() => void handleRazorpayCheckout()}
          >
            Pay {formatCurrency(order.totalAmount)} with Razorpay ({selectedMethod})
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
                  Transaction Failed — {payment.failureReason ?? 'The previous payment attempt failed. You can retry now.'}
                </p>
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  isLoading={isProcessing}
                  leftIcon={<RefreshCw className="h-4 w-4" />}
                  onClick={() => void handleRazorpayCheckout()}
                >
                  Retry Payment with Razorpay
                </Button>
              </div>
            ) : (
              <Button
                variant="primary"
                size="lg"
                fullWidth
                isLoading={isProcessing}
                onClick={() => void handleRazorpayCheckout()}
              >
                Complete Payment with Razorpay
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
