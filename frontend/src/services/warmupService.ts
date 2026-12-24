import type { AuthSession } from '../types/auth.types';
import { API_ENDPOINTS } from './api/apiEndpoints';
import { axiosInstance } from './api/axiosInstance';

const warmedSessions = new Set<string>();

function buildWarmupTasks(session: AuthSession): Array<Promise<unknown>> {
  const opts = { timeout: 25_000 };
  const role = session.role;

  if (role === 'CUSTOMER') {
    return [
      axiosInstance.get(API_ENDPOINTS.RESTAURANTS.BASE, opts),
      axiosInstance.get(API_ENDPOINTS.FOODS.BASE, opts),
      axiosInstance.get(API_ENDPOINTS.ORDERS.BY_CUSTOMER(session.userId), opts),
      axiosInstance.get(API_ENDPOINTS.NOTIFICATIONS.BY_USER(session.userId), opts),
      axiosInstance.post('/api/ai/warmup', {}, opts),
    ];
  }

  if (role === 'RESTAURANT') {
    return [
      axiosInstance.get(API_ENDPOINTS.RESTAURANTS.BASE, opts),
      axiosInstance.get(API_ENDPOINTS.FOODS.BASE, opts),
      axiosInstance.post('/api/ai/warmup', {}, opts),
    ];
  }

  if (role === 'DELIVERY_PARTNER') {
    return [
      axiosInstance.get(API_ENDPOINTS.DELIVERIES.BY_PARTNER(session.userId), opts),
      axiosInstance.post('/api/ai/warmup', {}, opts),
    ];
  }

  if (role === 'ADMIN') {
    return [
      axiosInstance.get(API_ENDPOINTS.ADMIN.ORDERS, opts),
      axiosInstance.get(API_ENDPOINTS.ADMIN.RESTAURANTS, opts),
      axiosInstance.post('/api/ai/warmup', {}, opts),
    ];
  }

  return [axiosInstance.post('/api/ai/warmup', {}, opts)];
}

export function triggerLoginWarmup(session: AuthSession): void {
  const key = `${session.userId}:${session.role}`;
  if (warmedSessions.has(key)) {
    return;
  }
  warmedSessions.add(key);

  const tasks = buildWarmupTasks(session);
  void Promise.allSettled(tasks);
}

export function clearWarmupState(): void {
  warmedSessions.clear();
}
