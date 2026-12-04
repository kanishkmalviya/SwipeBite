import type { AddressResponse } from '../types/user.types';

export function formatCurrency(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return '₹0.00';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsed);
}

export function formatAddress(address: AddressResponse): string {
  return [
    address.houseNumber,
    address.street,
    address.area,
    address.city,
    address.state,
    address.pincode,
  ]
    .filter((part) => Boolean(part && part.trim().length > 0))
    .join(', ');
}

export function isDefaultAddress(address: AddressResponse): boolean {
  return Boolean(address.default ?? address.isDefault);
}

export function formatStatusLabel(status: string | null | undefined): string {
  if (!status) return 'Unknown';
  return status
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export const FALLBACK_FOOD_IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" fill="none">
      <rect width="800" height="600" fill="#FFF1F2"/>
      <circle cx="400" cy="300" r="170" fill="#FFE4E6"/>
      <circle cx="400" cy="300" r="130" fill="#FFFFFF" stroke="#FDA4AF" stroke-width="6"/>
      <path d="M350 265c0-25 22-45 50-45s50 20 50 45c0 22-16 40-37 44v66h-26v-66c-21-4-37-22-37-44z" fill="#F43F5E"/>
      <text x="400" y="515" text-anchor="middle" font-family="sans-serif" font-size="24" font-weight="600" fill="#9F1239">SwipeBite Dish</text>
    </svg>`
  );

export function resolveFoodImage(imageUrl: string | null | undefined): string {
  if (!imageUrl || !imageUrl.trim()) {
    return FALLBACK_FOOD_IMAGE;
  }
  const trimmed = imageUrl.trim();
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('data:image/')
  ) {
    return trimmed;
  }
  return FALLBACK_FOOD_IMAGE;
}
