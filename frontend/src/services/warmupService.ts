import type { AuthSession } from '../types/auth.types';
import { API_ENDPOINTS } from './api/apiEndpoints';
import { axiosInstance } from './api/axiosInstance';

const warmedSessions = new Set<string>();

function buildAllServiceWarmupTasks(session: AuthSession): Array<Promise<unknown>> {
  const opts = { timeout: 25_000 };

  // Parallel warm-up across all microservices immediately after login (non-blocking)
  return [
    axiosInstance.get(API_ENDPOINTS.USERS.BY_ID(session.userId), opts),
    axiosInstance.get(API_ENDPOINTS.RESTAURANTS.BASE, opts),
    axiosInstance.get(API_ENDPOINTS.FOODS.BASE, opts),
    axiosInstance.get(API_ENDPOINTS.SWIPES.BY_CUSTOMER(session.userId), opts),
    axiosInstance.get(API_ENDPOINTS.ORDERS.BY_CUSTOMER(session.userId), opts),
    axiosInstance.get(API_ENDPOINTS.PAYMENTS.BY_CUSTOMER(session.userId), opts),
    axiosInstance.get(API_ENDPOINTS.DELIVERIES.BY_CUSTOMER(session.userId), opts),
    axiosInstance.get(API_ENDPOINTS.NOTIFICATIONS.BY_USER(session.userId), opts),
    axiosInstance.post('/api/ai/warmup', {}, opts),
  ];
}

export function triggerLoginWarmup(session: AuthSession): void {
  const key = `${session.userId}:${session.role}`;
  if (warmedSessions.has(key)) {
    return;
  }
  warmedSessions.add(key);

  const tasks = buildAllServiceWarmupTasks(session);
  void Promise.allSettled(tasks);
}

export function clearWarmupState(): void {
  warmedSessions.clear();
}
