import { useEffect, useRef } from 'react';
import { useAuth } from '../hooks/useAuth';
import { API_BASE_URL } from '../utils/constants';
import { isTokenExpired } from '../utils/storage';

export type RealtimeCallback<T = unknown> = (data: T) => void;

interface ListenerEntry {
  eventType: string;
  callback: RealtimeCallback<unknown>;
}

const MAX_RECONNECT_DELAY_MS = 30000;
const BASE_RECONNECT_DELAY_MS = 1000;

class RealtimeManager {
  private eventSource: EventSource | null = null;
  private activeToken: string | null = null;
  private listeners = new Set<ListenerEntry>();
  private attachedEventTypes = new Set<string>();
  private retryCount = 0;
  private reconnectTimer: number | null = null;

  subscribe(entry: ListenerEntry, token: string | null): () => void {
    this.listeners.add(entry);

    if (token && !isTokenExpired(token)) {
      if (this.activeToken !== token) {
        this.disconnect();
        this.activeToken = token;
        this.connect();
      } else if (this.eventSource) {
        this.attachEventListener(entry.eventType);
      } else if (this.reconnectTimer === null) {
        this.connect();
      }
    } else if (!token && this.eventSource) {
      this.disconnect();
    }

    return () => {
      this.listeners.delete(entry);
      if (this.listeners.size === 0) {
        this.disconnect();
      }
    };
  }

  syncToken(token: string | null): void {
    if (this.listeners.size === 0) {
      this.disconnect();
      return;
    }

    if (!token || isTokenExpired(token)) {
      this.disconnect();
      return;
    }

    if (this.activeToken !== token) {
      this.disconnect();
      this.activeToken = token;
      this.connect();
    }
  }

  private connect(): void {
    if (!this.activeToken || this.listeners.size === 0) return;

    this.clearReconnectTimer();
    const streamUrl = `${API_BASE_URL}/api/events/stream?token=${encodeURIComponent(this.activeToken)}`;
    const source = new EventSource(streamUrl);
    this.eventSource = source;
    this.attachedEventTypes.clear();

    source.onopen = () => {
      this.retryCount = 0;
    };

    source.onmessage = (event: MessageEvent<string>) => {
      const parsed = this.parsePayload(event.data);
      const inferredType = this.extractEventType(parsed);
      if (inferredType) {
        this.dispatch(inferredType, parsed);
      }
      this.dispatch('message', parsed);
    };

    source.onerror = () => {
      if (this.eventSource === source) {
        source.close();
        this.eventSource = null;
        this.attachedEventTypes.clear();
      }
      this.scheduleReconnect();
    };

    for (const entry of this.listeners) {
      this.attachEventListener(entry.eventType);
    }
  }

  private attachEventListener(eventType: string): void {
    if (
      !this.eventSource ||
      eventType === 'message' ||
      this.attachedEventTypes.has(eventType)
    ) {
      return;
    }

    this.attachedEventTypes.add(eventType);
    this.eventSource.addEventListener(eventType, (event: Event) => {
      const messageEvent = event as MessageEvent<string>;
      const parsed = this.parsePayload(messageEvent.data);
      this.dispatch(eventType, parsed);
    });
  }

  private dispatch(eventType: string, data: unknown): void {
    for (const entry of this.listeners) {
      if (entry.eventType === eventType || entry.eventType === '*') {
        entry.callback(data);
      }
    }
  }

  private parsePayload(raw: string): unknown {
    if (!raw) return null;
    try {
      return JSON.parse(raw) as unknown;
    } catch {
      return raw;
    }
  }

  private extractEventType(payload: unknown): string | null {
    if (!payload || typeof payload !== 'object') return null;
    const record = payload as Record<string, unknown>;
    if (typeof record.eventType === 'string' && record.eventType) {
      return record.eventType;
    }
    if (typeof record.type === 'string' && record.type) {
      return record.type;
    }
    return null;
  }

  private scheduleReconnect(): void {
    if (!this.activeToken || this.listeners.size === 0 || isTokenExpired(this.activeToken)) {
      return;
    }
    if (this.reconnectTimer !== null) return;

    const delay = Math.min(
      MAX_RECONNECT_DELAY_MS,
      BASE_RECONNECT_DELAY_MS * Math.pow(2, this.retryCount)
    );
    this.retryCount += 1;

    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private disconnect(): void {
    this.clearReconnectTimer();
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
    this.attachedEventTypes.clear();
    this.activeToken = null;
    this.retryCount = 0;
  }
}

const realtimeManager = new RealtimeManager();

export function useRealtime<T = unknown>(
  eventType: string,
  callback: RealtimeCallback<T>
): void {
  const { isAuthenticated, session } = useAuth();
  const callbackRef = useRef<RealtimeCallback<T>>(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  const token = isAuthenticated && session?.token ? session.token : null;

  useEffect(() => {
    if (!token) {
      realtimeManager.syncToken(null);
      return;
    }

    const entry: ListenerEntry = {
      eventType,
      callback: (data: unknown) => {
        callbackRef.current(data as T);
      },
    };

    return realtimeManager.subscribe(entry, token);
  }, [eventType, token]);
}
