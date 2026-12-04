import { useCallback, useEffect, useState } from 'react';
import { Flame, Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { Loader } from '../components/common/Loader';
import { FoodCard } from '../components/food/FoodCard';
import { useApp } from '../context/AppContext';
import { useCart } from '../context/CartContext';
import { useAuth } from '../hooks/useAuth';
import { handleApiError } from '../services/api/apiErrorHandler';
import { foodService } from '../services/foodService';
import { restaurantService } from '../services/restaurantService';
import { swipeService } from '../services/swipeService';
import type { FoodItemResponse } from '../types/food.types';
import type { RestaurantResponse } from '../types/restaurant.types';

interface FavoriteEntry {
  swipeId: number;
  food: FoodItemResponse;
}

export function FavoritesPage() {
  const { session } = useAuth();
  const { addToCart, totalItems } = useCart();
  const { showToast } = useApp();

  const [favorites, setFavorites] = useState<FavoriteEntry[]>([]);
  const [restaurantsMap, setRestaurantsMap] = useState<Record<number, RestaurantResponse>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<number | null>(null);

  const loadFavorites = useCallback(async () => {
    if (!session?.userId) return;
    setIsLoading(true);
    setError(null);

    try {
      const [selectedSwipes, allFoods, allRestaurants] = await Promise.all([
        swipeService.getSelectedFoods(session.userId),
        foodService.getAllFoodItems(),
        restaurantService.getAllRestaurants().catch(() => [] as RestaurantResponse[]),
      ]);

      const foodById = new Map(allFoods.map((f) => [f.id, f]));
      const restRecord: Record<number, RestaurantResponse> = {};
      allRestaurants.forEach((r) => {
        restRecord[r.id] = r;
      });
      setRestaurantsMap(restRecord);

      const resolved: FavoriteEntry[] = [];
      selectedSwipes.forEach((swipe) => {
        const food = foodById.get(swipe.foodId);
        if (food && swipe.id !== null) {
          resolved.push({ swipeId: swipe.id, food });
        }
      });

      setFavorites(resolved);
    } catch (err) {
      setError(handleApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, [session?.userId]);

  useEffect(() => {
    void loadFavorites();
  }, [loadFavorites]);

  const handleRemoveFavorite = async (swipeId: number, foodName: string) => {
    setRemovingId(swipeId);
    try {
      await swipeService.deleteSwipe(swipeId);
      setFavorites((prev) => prev.filter((item) => item.swipeId !== swipeId));
      showToast(`Removed ${foodName} from favorites`, 'info');
    } catch (err) {
      showToast('Could not remove favorite', 'error', handleApiError(err).message);
    } finally {
      setRemovingId(null);
    }
  };

  if (isLoading) {
    return <Loader fullPage label="Loading your liked dishes..." />;
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <ErrorState
          title="Could not load favorites"
          message={error}
          onRetry={loadFavorites}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            <Heart className="h-7 w-7 fill-brand-500 text-brand-500" />
            Liked Dishes
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Dishes you swiped right on. Add them to your cart whenever you&apos;re ready
            to order.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link to="/discover">
            <Button variant="outline" size="sm" leftIcon={<Flame className="h-4 w-4" />}>
              Keep Swiping
            </Button>
          </Link>
          {totalItems > 0 && (
            <Link to="/cart">
              <Button
                variant="primary"
                size="sm"
                leftIcon={<ShoppingBag className="h-4 w-4" />}
              >
                Cart ({totalItems})
              </Button>
            </Link>
          )}
        </div>
      </div>

      {favorites.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-7 w-7" />}
          title="No liked dishes yet"
          description="Head over to the swipe deck and swipe right on dishes that catch your eye."
          action={
            <Link to="/discover">
              <Button variant="primary">Explore Swipe Deck</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {favorites.map(({ swipeId, food }) => (
            <FoodCard
              key={swipeId}
              food={food}
              restaurantName={restaurantsMap[food.restaurantId]?.restaurantName}
              onAddToCart={(item) => {
                const added = addToCart(item, 1);
                if (added) {
                  showToast(`${item.foodName} added to cart`, 'success');
                }
              }}
              extraAction={
                <Button
                  variant="ghost"
                  size="sm"
                  isLoading={removingId === swipeId}
                  onClick={() => void handleRemoveFavorite(swipeId, food.foodName)}
                  aria-label={`Remove ${food.foodName} from favorites`}
                  title="Remove from favorites"
                >
                  <Trash2 className="h-4 w-4 text-rose-500" />
                </Button>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
