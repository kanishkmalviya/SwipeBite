import axios from 'axios';
import { API_BASE_URL, REQUEST_TIMEOUT_MS } from '../../utils/constants';
import { clearStoredSession, getStoredSession, isTokenExpired } from '../../utils/storage';

type UnauthorizedListener = () => void;

const unauthorizedListeners = new Set<UnauthorizedListener>();

export function subscribeUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

function notifyUnauthorized(): void {
  unauthorizedListeners.forEach((listener) => listener());
}

export const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosInstance.interceptors.request.use((config) => {
  const session = getStoredSession();
  if (session?.token) {
    if (isTokenExpired(session.token)) {
      clearStoredSession();
      notifyUnauthorized();
      return Promise.reject(new axios.Cancel('Session expired'));
    }
    config.headers.Authorization = `${session.tokenType || 'Bearer'} ${session.token}`;
  }
  return config;
});

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const requestUrl = error.config?.url ?? '';
      if (!requestUrl.includes('/api/auth/login')) {
        clearStoredSession();
        notifyUnauthorized();
      }
    }
    return Promise.reject(error);
  }
);
