import axios from 'axios';

export interface ParsedApiError {
  status: number | null;
  message: string;
  isNetworkError: boolean;
  isTimeout: boolean;
}

interface BackendErrorPayload {
  message?: string;
  error?: string;
  status?: number;
}

const KNOWN_SAFE_MESSAGES = [
  'Invalid email or password',
  'Email already registered',
  'Mobile number already registered',
  'Email already exists',
  'Mobile number already exists',
  'User not found',
  'Restaurant not found',
  'Restaurant email already exists',
  'Restaurant phone number already exists',
  'Food item not found',
  'Order not found',
  'Order must contain at least one food item',
  'All food items must belong to the same restaurant',
  'Delivered order cannot be cancelled',
  'Payment not found',
  'Payment already exists for this order',
  'Amount must be greater than zero',
  'Status must be SUCCESS or FAILED',
  'Delivery not found',
  'Delivery already exists for this order',
  'Invalid delivery status',
  'Location not available',
  'This food has already been swiped by this customer',
  'Swipe direction must be RIGHT or LEFT',
];

function sanitizeBackendMessage(raw: string | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Never expose stack traces or Java class internals
  if (
    trimmed.includes('Exception') ||
    trimmed.includes('java.') ||
    trimmed.includes('org.springframework') ||
    trimmed.includes('\n\tat ')
  ) {
    return null;
  }

  const matched = KNOWN_SAFE_MESSAGES.find((msg) =>
    trimmed.toLowerCase().includes(msg.toLowerCase())
  );
  if (matched) return trimmed;

  if (trimmed.length <= 160 && !trimmed.includes('{') && !trimmed.includes('SQL')) {
    return trimmed;
  }
  return null;
}

export function handleApiError(error: unknown): ParsedApiError {
  if (axios.isAxiosError(error)) {
    if (error.code === 'ECONNABORTED' || error.message.toLowerCase().includes('timeout')) {
      return {
        status: null,
        message: 'The request timed out. Please check your connection and try again.',
        isNetworkError: true,
        isTimeout: true,
      };
    }

    if (!error.response) {
      return {
        status: null,
        message:
          'Unable to reach the SwipeBite API Gateway. Make sure the backend services are running.',
        isNetworkError: true,
        isTimeout: false,
      };
    }

    const status = error.response.status;
    const payload = error.response.data as BackendErrorPayload | string | undefined;
    const rawMsg =
      typeof payload === 'string'
        ? payload
        : payload?.message || (payload?.error !== status.toString() ? payload?.error : undefined);
    const safeMsg = sanitizeBackendMessage(rawMsg);

    switch (status) {
      case 400:
        return {
          status,
          message: safeMsg ?? 'Please check the submitted details and try again.',
          isNetworkError: false,
          isTimeout: false,
        };
      case 401:
        return {
          status,
          message: safeMsg ?? 'Your session has expired or credentials are invalid.',
          isNetworkError: false,
          isTimeout: false,
        };
      case 403:
        return {
          status,
          message: 'You do not have permission to perform this action.',
          isNetworkError: false,
          isTimeout: false,
        };
      case 404:
        return {
          status,
          message: safeMsg ?? 'The requested resource was not found.',
          isNetworkError: false,
          isTimeout: false,
        };
      case 409:
        return {
          status,
          message: safeMsg ?? 'This record already exists.',
          isNetworkError: false,
          isTimeout: false,
        };
      default:
        return {
          status,
          message: safeMsg ?? 'Something went wrong on the server. Please try again shortly.',
          isNetworkError: false,
          isTimeout: false,
        };
    }
  }

  return {
    status: null,
    message: 'An unexpected error occurred. Please try again.',
    isNetworkError: false,
    isTimeout: false,
  };
}
