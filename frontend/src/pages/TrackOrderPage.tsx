import { ArrowLeft, RefreshCw, Truck } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { Loader } from '../components/common/Loader';
import { DeliveryTimeline } from '../components/delivery/DeliveryTimeline';
import { useDeliveryTracking } from '../hooks/useDeliveryTracking';

export function TrackOrderPage() {
  const { id } = useParams<{ id: string }>();
  const orderId = Number(id);
  const {
    delivery,
    latestLocation,
    isLoading,
    error,
    notAssignedYet,
    reload,
  } = useDeliveryTracking(Number.isFinite(orderId) && orderId > 0 ? orderId : null);

  if (isLoading) {
    return <Loader fullPage label="Loading delivery status..." />;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Link to={`/orders/${orderId}`}>
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
          >
            Order #{orderId} Details
          </Button>
        </Link>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void reload()}
          leftIcon={<RefreshCw className="h-4 w-4" />}
        >
          Refresh Status
        </Button>
      </div>

      <div className="mb-6">
        <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900 sm:text-3xl">
          <Truck className="h-7 w-7 text-brand-500" />
          Delivery Tracking
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Status updates automatically every 12 seconds while delivery is active.
        </p>
      </div>

      {error ? (
        <ErrorState
          title="Could not load delivery tracking"
          message={error}
          onRetry={() => void reload()}
        />
      ) : notAssignedYet || !delivery ? (
        <EmptyState
          icon={<Truck className="h-7 w-7" />}
          title="Delivery not dispatched yet"
          description="Your order has not been assigned to delivery yet. Once the restaurant creates a delivery record, live milestones will appear here."
          action={
            <Button
              variant="outline"
              onClick={() => void reload()}
              leftIcon={<RefreshCw className="h-4 w-4" />}
            >
              Check Again
            </Button>
          }
        />
      ) : (
        <DeliveryTimeline delivery={delivery} latestLocation={latestLocation} />
      )}
    </div>
  );
}
