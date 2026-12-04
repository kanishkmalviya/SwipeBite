import type { AuthSession } from '../types/auth.types';
import type { CartItem } from '../types/order.types';
import { STORAGE_KEYS } from './constants';

export interface StoredCart {
  restaurantId: number | null;
  items: CartItem[];
}

export function getStoredSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.AUTH_SESSION);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed.token || !parsed.userId || !parsed.role || !parsed.email) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function setStoredSession(session: AuthSession): void {
  localStorage.setItem(STORAGE_KEYS.AUTH_SESSION, JSON.stringify(session));
}

export function clearStoredSession(): void {
  localStorage.removeItem(STORAGE_KEYS.AUTH_SESSION);
}

export function isTokenExpired(token: string): boolean {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const payload = JSON.parse(jsonPayload) as { exp?: number };
    if (typeof payload.exp !== 'number') return false;
    return Date.now() >= payload.exp * 1000;
  } catch {
    return true;
  }
}

export function getStoredCart(): StoredCart {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CART);
    if (!raw) return { restaurantId: null, items: [] };
    const parsed = JSON.parse(raw) as StoredCart;
    if (!Array.isArray(parsed.items)) {
      return { restaurantId: null, items: [] };
    }
    return {
      restaurantId: typeof parsed.restaurantId === 'number' ? parsed.restaurantId : null,
      items: parsed.items,
    };
  } catch {
    return { restaurantId: null, items: [] };
  }
}

export function setStoredCart(cart: StoredCart): void {
  localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
}

export function clearStoredCart(): void {
  localStorage.removeItem(STORAGE_KEYS.CART);
}
