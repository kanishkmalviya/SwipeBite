import { useCallback, useEffect, useState } from 'react';
import { handleApiError } from '../services/api/apiErrorHandler';
import { deliveryService } from '../services/deliveryService';
import type {
  DeliveryLocationResponse,
  DeliveryResponse,
} from '../types/delivery.types';
import { useRealtime } from './useRealtime';

export function useDeliveryTracking(orderId: number | null) {
  const [delivery, setDelivery] = useState<DeliveryResponse | null>(null);
  const [latestLocation, setLatestLocation] =
    useState<DeliveryLocationResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [notAssignedYet, setNotAssignedYet] = useState<boolean>(false);

  const fetchTracking = useCallback(
    async (silent = false) => {
      if (!orderId) {
        setIsLoading(false);
        return;
      }
      if (!silent) setIsLoading(true);
      setError(null);

      try {
        const deliveryData = await deliveryService.getDeliveryByOrderId(orderId);
        setDelivery(deliveryData);
        setNotAssignedYet(false);

        try {
          const loc = await deliveryService.getLatestLocation(deliveryData.id);
          setLatestLocation(loc);
        } catch {
          // Backend returns 404 "Location not available" when no coordinates exist
          setLatestLocation(null);
        }
      } catch (err) {
        const parsed = handleApiError(err);
        if (parsed.status === 404) {
          setNotAssignedYet(true);
          setDelivery(null);
        } else {
          setError(parsed.message);
        }
      } finally {
        if (!silent) setIsLoading(false);
      }
    },
    [orderId]
  );

  useEffect(() => {
    void fetchTracking(false);
  }, [fetchTracking]);

  const handleRealtimeRefresh = useCallback(() => {
    void fetchTracking(true);
  }, [fetchTracking]);

  useRealtime('delivery-updated', handleRealtimeRefresh);
  useRealtime('order-status-updated', handleRealtimeRefresh);

  // Poll every 12 seconds while delivery is active
  useEffect(() => {
    if (!orderId) return;
    if (
      delivery &&
      (delivery.deliveryStatus === 'DELIVERED' || delivery.deliveryStatus === 'FAILED')
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      void fetchTracking(true);
    }, 12000);
    return () => window.clearInterval(timer);
  }, [orderId, delivery, fetchTracking]);

  return {
    delivery,
    latestLocation,
    isLoading,
    error,
    notAssignedYet,
    reload: () => fetchTracking(false),
  };
}
