import { useCallback, useRef } from 'react';
import { MapPin, MapPinOff } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../hooks/useAuth';
import { useGeolocationTracking } from '../../hooks/useGeolocationTracking';
import { aiService } from '../../services/aiService';
import type { AiChatRequest } from '../../types/ai.types';
import { RoleAssistantWidget } from './RoleAssistantWidget';

const CUSTOMER_PROMPTS = [
  'Find nearby pizza restaurants',
  'Track my latest order',
  'Show my payment history',
  'Find dishes under ₹400 nearby',
];

export function CustomerAssistantWidget() {
  const { isAuthenticated, session } = useAuth();
  const { items, restaurantId, subtotal, totalItems } = useCart();
  const isNearbyActiveRef = useRef(false);

  const geo = useGeolocationTracking(isAuthenticated, () => {
    // Smart threshold reached (>=200m and >=45s) while tracking is active
    if (isNearbyActiveRef.current) {
      // Next nearby query or user refresh uses updated coordinates automatically
    }
  });

  const handleSend = useCallback(
    (payload: AiChatRequest) => {
      const lower = payload.message.toLowerCase();
      if (lower.includes('nearby') || lower.includes('near me') || lower.includes('restaurant') || lower.includes('dish')) {
        isNearbyActiveRef.current = true;
      }

      const location =
        geo.isTracking && geo.latitude !== null && geo.longitude !== null
          ? {
              latitude: geo.latitude,
              longitude: geo.longitude,
              accuracy: geo.accuracy ?? 0,
              trackingEnabled: true,
            }
          : undefined;

      return aiService.sendCustomerMessage({
        ...payload,
        location,
        cart: {
          restaurantId,
          itemCount: totalItems,
          subtotal,
          items: items.map((i) => ({
            foodId: i.food.id,
            foodName: i.food.foodName,
            price: i.food.price,
            quantity: i.quantity,
          })),
        },
      });
    },
    [geo.isTracking, geo.latitude, geo.longitude, geo.accuracy, restaurantId, totalItems, subtotal, items]
  );

  if (!isAuthenticated || session?.role !== 'CUSTOMER') {
    return null;
  }

  const locationToggleButton = (
    <button
      type="button"
      onClick={() => (geo.isTracking ? geo.stopTracking() : geo.startTracking())}
      aria-label={geo.isTracking ? 'Stop live location tracking' : 'Start live location tracking'}
      title={geo.isTracking ? 'Stop Tracking' : 'Start Tracking'}
      className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold transition ${
        geo.isTracking ? 'bg-emerald-500/90 text-white hover:bg-emerald-600' : 'bg-white/20 text-white hover:bg-white/30'
      }`}
    >
      {geo.isTracking ? <MapPin className="h-3 w-3" /> : <MapPinOff className="h-3 w-3" />}
      <span>{geo.isTracking ? 'Live' : 'Track'}</span>
    </button>
  );

  const statusBanner =
    geo.error || geo.isTracking ? (
      <div
        className={`border-b px-3 py-1.5 text-[11px] ${
          geo.error
            ? 'border-rose-200 bg-rose-50 text-rose-700'
            : 'border-emerald-200 bg-emerald-50 text-emerald-700'
        }`}
      >
        {geo.error
          ? geo.error
          : geo.latitude !== null && geo.longitude !== null
          ? `Live location active (±${Math.round(geo.accuracy ?? 0)}m)`
          : 'Waiting for GPS location...'}
      </div>
    ) : null;

  return (
    <RoleAssistantWidget
      title="SwipeBite AI"
      subtitle="MCP-powered order & food assistant"
      welcomeMessage="Hi! I am your SwipeBite AI Assistant. Enable Live Location Tracking (top-right) for nearby restaurant & dish discovery, or ask about your orders and payments."
      quickPrompts={CUSTOMER_PROMPTS}
      accentBgClass="bg-brand-500 hover:bg-brand-600"
      headerExtra={locationToggleButton}
      statusBanner={statusBanner}
      onSend={handleSend}
    />
  );
}
