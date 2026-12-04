export const API_BASE_URL: string =
  import.meta.env.VITE_API_BASE_URL !== undefined
    ? import.meta.env.VITE_API_BASE_URL
    : 'http://localhost:8080';

export const REQUEST_TIMEOUT_MS = 30000;

export const STORAGE_KEYS = {
  AUTH_SESSION: 'swipebite_auth_session',
  CART: 'swipebite_cart',
} as const;

export const DELIVERY_STATUS_STEPS = [
  'PENDING',
  'ASSIGNED',
  'PICKED_UP',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
] as const;

export const ORDER_STATUS_OPTIONS = [
  'PLACED',
  'CONFIRMED',
  'PREPARING',
  'READY',
  'PICKED_UP',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
] as const;

export const PAYMENT_METHOD_OPTIONS = [
  { value: 'UPI', label: 'UPI Instant Pay', description: 'Pay via any UPI app' },
  { value: 'CARD', label: 'Credit / Debit Card', description: 'Confirm card authorization' },
  { value: 'NET_BANKING', label: 'Net Banking', description: 'Direct bank transfer' },
  { value: 'CASH_ON_DELIVERY', label: 'Cash on Delivery', description: 'Pay upon arrival' },
] as const;

export const DAYS_OF_WEEK = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
] as const;
