import { useCallback, useEffect, useState } from 'react';
import { handleApiError } from '../services/api/apiErrorHandler';
import { orderService } from '../services/orderService';
import type { OrderResponse } from '../types/order.types';
import { useRealtime } from './useRealtime';

export function useOrders(customerId: number | null) {
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrders = useCallback(async (silent = false) => {
    if (!customerId) {
      setIsLoading(false);
      return;
    }
    if (!silent) {
      setIsLoading(true);
    }
    setError(null);
    try {
      const data = await orderService.getCustomerOrders(customerId);
      const sorted = [...data].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setOrders(sorted);
    } catch (err) {
      setError(handleApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, [customerId]);

  useEffect(() => {
    void fetchOrders();
  }, [fetchOrders]);

  const silentRefresh = useCallback(() => {
    void fetchOrders(true);
  }, [fetchOrders]);

  useRealtime('order-created', silentRefresh);
  useRealtime('order-status-updated', silentRefresh);
  useRealtime('payment-updated', silentRefresh);
  useRealtime('delivery-updated', silentRefresh);

  useEffect(() => {
    if (!customerId) return;
    const timer = window.setInterval(() => {
      void fetchOrders(true);
    }, 30000);
    return () => window.clearInterval(timer);
  }, [customerId, fetchOrders]);

  return {
    orders,
    isLoading,
    error,
    reload: fetchOrders,
  };
}
