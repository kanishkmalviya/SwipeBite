import { useCallback, useEffect, useState } from 'react';
import { MapPin, RefreshCw, Truck } from 'lucide-react';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { Loader } from '../components/common/Loader';
import { StatusBadge } from '../components/common/StatusBadge';
import { DeliveryScooterBadge } from '../components/common/MotionPrimitives';
import { RoleAssistantWidget } from '../components/ai/RoleAssistantWidget';
import { aiService } from '../services/aiService';
import { useApp } from '../context/AppContext';
import { useAuth } from '../hooks/useAuth';
import { useRealtime } from '../hooks/useRealtime';
import { handleApiError } from '../services/api/apiErrorHandler';
import { deliveryService } from '../services/deliveryService';
import type {
  DeliveryResponse,
  PartnerDeliveryStatusUpdate,
} from '../types/delivery.types';
import { formatDateTime } from '../utils/formatters';

const PARTNER_NEXT_STATUSES: PartnerDeliveryStatusUpdate[] = [
  'PICKED_UP',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'FAILED',
];

export function DeliveryDashboardPage() {
  const { session } = useAuth();
  const { showToast } = useApp();

  const [deliveries, setDeliveries] = useState<DeliveryResponse[]>([]);
  const [coords, setCoords] = useState<Record<number, { lat: string; lng: string }>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const loadDeliveries = useCallback(async (silent = false) => {
    if (!session?.userId) return;
    if (!silent) {
      setIsLoading(true);
    }
    setError(null);
    try {
      const list = await deliveryService.getPartnerDeliveries(session.userId);
      setDeliveries(
        [...list].sort(
          (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        )
      );
    } catch (err) {
      setError(handleApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, [session?.userId]);

  useEffect(() => {
    void loadDeliveries();
  }, [loadDeliveries]);

  const silentRefresh = useCallback(() => {
    void loadDeliveries(true);
  }, [loadDeliveries]);

  useRealtime('delivery-updated', silentRefresh);
  useRealtime('order-ready', silentRefresh);
  useRealtime('delivery-available', silentRefresh);

  // Background polling fallback so delivery partner dashboard stays synced silently
  useEffect(() => {
    if (!session?.userId) return;
    const timer = window.setInterval(() => {
      void loadDeliveries(true);
    }, 30000);
    return () => window.clearInterval(timer);
  }, [session?.userId, loadDeliveries]);

  const handleStatusUpdate = async (
    deliveryId: number,
    status: PartnerDeliveryStatusUpdate
  ) => {
    setUpdatingId(deliveryId);
    try {
      const updated = await deliveryService.updateDeliveryStatus(deliveryId, status);
      setDeliveries((prev) => prev.map((d) => (d.id === deliveryId ? updated : d)));
      showToast(`Delivery #${deliveryId} marked ${status}`, 'success');
    } catch (err) {
      showToast('Status update failed', 'error', handleApiError(err).message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSubmitCoordinates = async (deliveryId: number) => {
    if (!session?.userId) return;
    const entry = coords[deliveryId];
    const latitude = Number(entry?.lat);
    const longitude = Number(entry?.lng);
    if (
      !entry?.lat ||
      !entry?.lng ||
      Number.isNaN(latitude) ||
      Number.isNaN(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      showToast('Enter valid latitude (-90..90) and longitude (-180..180)', 'error');
      return;
    }

    setUpdatingId(deliveryId);
    try {
      await deliveryService.updateLocation({
        deliveryId,
        deliveryPartnerId: session.userId,
        latitude,
        longitude,
      });
      showToast('Location coordinates recorded', 'success');
    } catch (err) {
      showToast('Location update failed', 'error', handleApiError(err).message);
    } finally {
      setUpdatingId(null);
    }
  };

  if (isLoading) {
    return <Loader fullPage label="Loading assigned deliveries..." />;
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <ErrorState message={error} onRetry={loadDeliveries} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-2">
            <DeliveryScooterBadge />
          </div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            <Truck className="h-7 w-7 text-brand-500" />
            Delivery Partner Portal
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Partner ID #{session?.userId} • Update pickup and delivery milestones.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadDeliveries(false)}
          leftIcon={<RefreshCw className="h-4 w-4" />}
        >
          Refresh
        </Button>
      </div>

      {deliveries.length === 0 ? (
        <EmptyState
          icon={<Truck className="h-7 w-7" />}
          title="No assigned deliveries"
          description="Deliveries assigned to your Partner ID by restaurants will appear here."
        />
      ) : (
        <div className="space-y-4">
          {deliveries.map((delivery) => {
            const isTerminal =
              delivery.deliveryStatus === 'DELIVERED' ||
              delivery.deliveryStatus === 'FAILED';
            return (
              <article
                key={delivery.id}
                className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900">
                      Delivery #{delivery.id} (Order #{delivery.orderId})
                    </h2>
                    <p className="text-xs text-slate-500">
                      Updated {formatDateTime(delivery.updatedAt)}
                    </p>
                  </div>
                  <StatusBadge status={delivery.deliveryStatus} />
                </div>

                <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                  <div className="rounded-2xl bg-surface-sand/60 p-3.5">
                    <p className="text-xs font-bold uppercase text-slate-400">
                      Pickup
                    </p>
                    <p className="mt-1 text-slate-800">{delivery.pickupAddress}</p>
                  </div>
                  <div className="rounded-2xl bg-surface-sand/60 p-3.5">
                    <p className="text-xs font-bold uppercase text-slate-400">
                      Dropoff
                    </p>
                    <p className="mt-1 text-slate-800">{delivery.deliveryAddress}</p>
                  </div>
                </div>

                {!isTerminal && (
                  <div className="space-y-3 pt-1">
                    <div className="flex flex-wrap gap-2">
                      {PARTNER_NEXT_STATUSES.map((statusOption) => (
                        <Button
                          key={statusOption}
                          variant={
                            statusOption === 'DELIVERED'
                              ? 'success'
                              : statusOption === 'FAILED'
                                ? 'danger'
                                : 'outline'
                          }
                          size="sm"
                          disabled={
                            updatingId === delivery.id ||
                            delivery.deliveryStatus === statusOption
                          }
                          onClick={() =>
                            void handleStatusUpdate(delivery.id, statusOption)
                          }
                        >
                          Mark {statusOption.replace(/_/g, ' ')}
                        </Button>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                      <MapPin className="h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Latitude"
                        value={coords[delivery.id]?.lat ?? ''}
                        onChange={(e) =>
                          setCoords((prev) => ({
                            ...prev,
                            [delivery.id]: {
                              lat: e.target.value,
                              lng: prev[delivery.id]?.lng ?? '',
                            },
                          }))
                        }
                        className="w-28 rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Longitude"
                        value={coords[delivery.id]?.lng ?? ''}
                        onChange={(e) =>
                          setCoords((prev) => ({
                            ...prev,
                            [delivery.id]: {
                              lat: prev[delivery.id]?.lat ?? '',
                              lng: e.target.value,
                            },
                          }))
                        }
                        className="w-28 rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={updatingId === delivery.id}
                        onClick={() => void handleSubmitCoordinates(delivery.id)}
                      >
                        Send Location
                      </Button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
      <RoleAssistantWidget
        title="Delivery AI Assistant"
        subtitle="MCP-powered assignments & stats"
        welcomeMessage="Hi! Ask me about your assigned deliveries, pickup status, or completion summary."
        quickPrompts={[
          'Show my assigned deliveries',
          'Show my completed deliveries summary',
          'Any pending deliveries right now?',
        ]}
        accentBgClass="bg-sky-600 hover:bg-sky-700"
        onSend={aiService.sendDeliveryMessage}
      />
    </div>
  );
}
