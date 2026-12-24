import { useMemo, useState } from 'react';
import { CheckCircle2, Clock, CreditCard, Flame, Package, RefreshCw, Store } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { Loader } from '../components/common/Loader';
import { OrderCard } from '../components/order/OrderCard';
import { useAuth } from '../hooks/useAuth';
import { useOrders } from '../hooks/useOrders';

type OrderTab = 'PLACED' | 'PENDING';
type PendingSubTab = 'PAYMENT_PENDING' | 'AWAITING_RESTAURANT';

export function MyOrdersPage() {
  const { session } = useAuth();
  const { orders, isLoading, error, reload } = useOrders(session?.userId ?? null);
  const [activeTab, setActiveTab] = useState<OrderTab>('PLACED');
  const [pendingSubTab, setPendingSubTab] = useState<PendingSubTab>('PAYMENT_PENDING');

  const { placedOrders, paymentPendingOrders, awaitingRestaurantOrders } = useMemo(() => {
    const placed: typeof orders = [];
    const paymentPending: typeof orders = [];
    const awaitingRestaurant: typeof orders = [];

    for (const order of orders) {
      const payStatus = (order.paymentStatus ?? '').toUpperCase();
      const ordStatus = (order.orderStatus ?? '').toUpperCase();
      const isPaid = payStatus === 'SUCCESS' || payStatus === 'COMPLETED';
      const isRestaurantAccepted = [
        'PREPARING',
        'PREPARED',
        'READY',
        'PICKED_UP',
        'OUT_FOR_DELIVERY',
        'DELIVERED',
      ].includes(ordStatus);

      if (isRestaurantAccepted || ordStatus === 'CANCELLED') {
        placed.push(order);
      } else if (isPaid) {
        // Payment & confirmation done, waiting for restaurant to accept/prepare
        awaitingRestaurant.push(order);
      } else {
        // Payment pending or failed
        paymentPending.push(order);
      }
    }

    return {
      placedOrders: placed,
      paymentPendingOrders: paymentPending,
      awaitingRestaurantOrders: awaitingRestaurant,
    };
  }, [orders]);

  const totalPendingCount = paymentPendingOrders.length + awaitingRestaurantOrders.length;
  const displayedOrders =
    activeTab === 'PLACED'
      ? placedOrders
      : pendingSubTab === 'PAYMENT_PENDING'
        ? paymentPendingOrders
        : awaitingRestaurantOrders;

  if (isLoading) {
    return <Loader fullPage label="Loading your orders..." />;
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <ErrorState
          title="Could not fetch orders"
          message={error}
          onRetry={reload}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            <Package className="h-7 w-7 text-brand-500" />
            My Orders
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track confirmed &amp; placed orders, or complete pending payments.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => reload()}
          leftIcon={<RefreshCw className="h-4 w-4" />}
        >
          Refresh
        </Button>
      </div>

      {/* Main Two-Section Tabs: Placed vs Pending */}
      <div className="mb-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => setActiveTab('PLACED')}
          className={`inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold transition-all ${
            activeTab === 'PLACED'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          Placed ({placedOrders.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('PENDING')}
          className={`inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold transition-all ${
            activeTab === 'PENDING'
              ? 'bg-amber-500 text-white shadow-sm'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Clock className="h-4 w-4" />
          Pending ({totalPendingCount})
        </button>
      </div>

      {/* Sub-buttons inside Pending */}
      {activeTab === 'PENDING' && (
        <div className="mb-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setPendingSubTab('PAYMENT_PENDING')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
              pendingSubTab === 'PAYMENT_PENDING'
                ? 'bg-rose-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <CreditCard className="h-3.5 w-3.5" />
            Payment Pending ({paymentPendingOrders.length})
          </button>

          <button
            type="button"
            onClick={() => setPendingSubTab('AWAITING_RESTAURANT')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
              pendingSubTab === 'AWAITING_RESTAURANT'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Store className="h-3.5 w-3.5" />
            Awaiting Restaurant ({awaitingRestaurantOrders.length})
          </button>
        </div>
      )}

      {orders.length === 0 ? (
        <EmptyState
          icon={<Package className="h-7 w-7" />}
          title="No orders placed yet"
          description="Discover dishes by swiping right and place your first order."
          action={
            <Link to="/discover">
              <Button variant="primary" leftIcon={<Flame className="h-4 w-4" />}>
                Start Swiping
              </Button>
            </Link>
          }
        />
      ) : displayedOrders.length === 0 ? (
        <EmptyState
          icon={<Package className="h-7 w-7" />}
          title={
            activeTab === 'PLACED'
              ? 'No placed orders yet'
              : pendingSubTab === 'PAYMENT_PENDING'
                ? 'No orders awaiting payment'
                : 'No orders awaiting restaurant'
          }
          description={
            activeTab === 'PLACED'
              ? 'Orders accepted by the restaurant will appear here.'
              : pendingSubTab === 'PAYMENT_PENDING'
                ? 'All your orders have completed payment.'
                : 'Confirmed orders waiting for restaurant acceptance will appear here.'
          }
        />
      ) : (
        <div className="space-y-4">
          {displayedOrders.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </div>
  );
}
