import { Check, Clock, MapPin, Plus, Store } from 'lucide-react';
import type { FoodItemResponse } from '../../types/food.types';
import type {
  RestaurantAddressResponse,
  RestaurantHoursResponse,
  RestaurantResponse,
} from '../../types/restaurant.types';
import { formatCurrency, resolveFoodImage } from '../../utils/formatters';
import { Button } from '../common/Button';
import { FoodBadge } from './FoodBadge';

interface FoodDetailsProps {
  food: FoodItemResponse;
  restaurant: RestaurantResponse | null;
  restaurantAddress: RestaurantAddressResponse | null;
  restaurantHours: RestaurantHoursResponse[];
  onAddToCart?: () => void;
  isCustomer: boolean;
  addedFeedback?: boolean;
}

export function FoodDetails({
  food,
  restaurant,
  restaurantAddress,
  restaurantHours,
  onAddToCart,
  isCustomer,
  addedFeedback = false,
}: FoodDetailsProps) {
  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-card">
      <div className="grid grid-cols-1 lg:grid-cols-2">
        <div className="relative min-h-[280px] bg-slate-100 lg:min-h-[440px]">
          <img
            src={resolveFoodImage(food.imageUrl)}
            alt={food.foodName}
            loading="lazy"
            decoding="async"
            onError={(event) => {
              event.currentTarget.src = resolveFoodImage('');
            }}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="flex flex-col justify-between p-6 sm:p-8 lg:p-10">
          <div>
            <FoodBadge
              vegetarian={food.vegetarian}
              available={food.available}
              category={food.category}
            />

            <div className="mt-4 flex flex-wrap items-baseline justify-between gap-4">
              <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                {food.foodName}
              </h1>
              <span className="text-2xl font-extrabold text-brand-600 tabular-nums">
                {formatCurrency(food.price)}
              </span>
            </div>

            <p className="mt-4 text-base leading-relaxed text-slate-600">
              {food.description || 'Freshly prepared dish available from our partner kitchen.'}
            </p>

            {/* Restaurant info */}
            <div className="mt-6 rounded-2xl border border-slate-100 bg-surface-sand/60 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Store className="h-4 w-4 text-brand-500" />
                <span>
                  {restaurant ? restaurant.restaurantName : `Restaurant #${food.restaurantId}`}
                </span>
                {restaurant?.cuisineType && (
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                    {restaurant.cuisineType}
                  </span>
                )}
              </div>

              {restaurant?.description && (
                <p className="text-xs text-slate-600">{restaurant.description}</p>
              )}

              {restaurantAddress && (
                <p className="flex items-start gap-2 text-xs text-slate-600">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span>
                    {[
                      restaurantAddress.houseNumber,
                      restaurantAddress.street,
                      restaurantAddress.area,
                      restaurantAddress.city,
                      restaurantAddress.state,
                      restaurantAddress.pincode,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                </p>
              )}

              {restaurantHours.length > 0 && (
                <div className="pt-2 border-t border-slate-200/70">
                  <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    Opening Hours
                  </p>
                  <div className="grid grid-cols-1 gap-1 text-xs text-slate-600 sm:grid-cols-2">
                    {restaurantHours.map((entry) => (
                      <div key={entry.id} className="flex justify-between gap-2">
                        <span className="font-medium">{entry.dayOfWeek.slice(0, 3)}</span>
                        <span>
                          {entry.closed
                            ? 'Closed'
                            : `${entry.openingTime.slice(0, 5)} – ${entry.closingTime.slice(0, 5)}`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {isCustomer && onAddToCart && (
            <div className="mt-8">
              <Button
                variant={addedFeedback ? 'success' : 'primary'}
                size="lg"
                fullWidth
                disabled={!food.available}
                onClick={onAddToCart}
                leftIcon={
                  addedFeedback ? (
                    <Check className="h-5 w-5" />
                  ) : (
                    <Plus className="h-5 w-5" />
                  )
                }
              >
                {!food.available
                  ? 'Currently Unavailable'
                  : addedFeedback
                    ? 'Added to Cart'
                    : 'Add to Cart'}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
