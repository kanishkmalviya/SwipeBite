import { useCallback, useEffect, useMemo, useState } from 'react';
import { handleApiError } from '../services/api/apiErrorHandler';
import { foodService } from '../services/foodService';
import { restaurantService } from '../services/restaurantService';
import { swipeService } from '../services/swipeService';
import type { FoodItemResponse } from '../types/food.types';
import type { RestaurantResponse } from '../types/restaurant.types';
import type { SwipeDirection, SwipeResponse } from '../types/swipe.types';
import { resolveFoodImage } from '../utils/formatters';

export interface DiscoverCardItem {
  food: FoodItemResponse;
  restaurantName: string;
  ownerId?: number;
}

export function useSwipe(customerId: number | null) {
  const [foods, setFoods] = useState<FoodItemResponse[]>([]);
  const [restaurantsMap, setRestaurantsMap] = useState<Record<number, RestaurantResponse>>({});
  const [selectedSwipes, setSelectedSwipes] = useState<SwipeResponse[]>([]);
  const [skippedFoodIds, setSkippedFoodIds] = useState<Set<number>>(new Set());
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [vegOnly, setVegOnly] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadDiscoveryData = useCallback(async () => {
    if (!customerId) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    setActionError(null);

    try {
      const [allFoods, allRestaurants, rightSwipes] = await Promise.all([
        foodService.getAllFoodItems(),
        restaurantService.getAllRestaurants().catch(() => [] as RestaurantResponse[]),
        swipeService.getSelectedFoods(customerId).catch(() => [] as SwipeResponse[]),
      ]);

      const restRecord: Record<number, RestaurantResponse> = {};
      allRestaurants.forEach((restaurant) => {
        restRecord[restaurant.id] = restaurant;
      });

      setFoods(allFoods);
      setRestaurantsMap(restRecord);
      setSelectedSwipes(rightSwipes);
    } catch (err) {
      setError(handleApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, [customerId]);

  useEffect(() => {
    void loadDiscoveryData();
  }, [loadDiscoveryData]);

  const likedFoodIds = useMemo(
    () => new Set(selectedSwipes.map((item) => item.foodId)),
    [selectedSwipes]
  );

  // Only show available dishes added by active restaurants
  const restaurantFoods = useMemo(() => {
    const hasRestaurantList = Object.keys(restaurantsMap).length > 0;
    return foods.filter(
      (food) =>
        food.available &&
        (!hasRestaurantList || Boolean(restaurantsMap[food.restaurantId]))
    );
  }, [foods, restaurantsMap]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    restaurantFoods.forEach((food) => {
      if (food.category?.trim()) {
        set.add(food.category.trim());
      }
    });
    return ['ALL', ...Array.from(set).sort()];
  }, [restaurantFoods]);

  const deck = useMemo<DiscoverCardItem[]>(() => {
    return restaurantFoods
      .filter((food) => !likedFoodIds.has(food.id))
      .filter((food) => !skippedFoodIds.has(food.id))
      .filter((food) =>
        selectedCategory === 'ALL'
          ? true
          : food.category?.toLowerCase() === selectedCategory.toLowerCase()
      )
      .filter((food) => (vegOnly ? food.vegetarian : true))
      .map((food) => ({
        food,
        restaurantName:
          restaurantsMap[food.restaurantId]?.restaurantName ??
          `Restaurant #${food.restaurantId}`,
        ownerId: restaurantsMap[food.restaurantId]?.ownerId,
      }));
  }, [restaurantFoods, likedFoodIds, skippedFoodIds, selectedCategory, vegOnly, restaurantsMap]);

  // Preload upcoming card images so swiping never waits on image decoding
  useEffect(() => {
    deck.slice(0, 6).forEach((item) => {
      const img = new Image();
      img.src = resolveFoodImage(item.food.imageUrl);
    });
  }, [deck]);

  const submitSwipe = useCallback(
    async (
      food: FoodItemResponse,
      direction: SwipeDirection
    ): Promise<SwipeResponse | null> => {
      if (!customerId) return null;
      setActionError(null);

      // Optimistically update UI immediately so swiping has zero lag
      if (direction === 'RIGHT') {
        const optimisticSwipe: SwipeResponse = {
          id: -Date.now(),
          customerId,
          foodId: food.id,
          restaurantId: food.restaurantId,
          swipeDirection: 'RIGHT',
          createdAt: new Date().toISOString(),
        };
        setSelectedSwipes((prev) =>
          prev.some((item) => item.foodId === food.id) ? prev : [...prev, optimisticSwipe]
        );
      } else {
        setSkippedFoodIds((prev) => {
          const next = new Set(prev);
          next.add(food.id);
          return next;
        });
      }

      try {
        const result = await swipeService.createSwipe({
          customerId,
          foodId: food.id,
          restaurantId: food.restaurantId,
          swipeDirection: direction,
        });

        if (direction === 'RIGHT') {
          setSelectedSwipes((prev) =>
            prev.map((item) => (item.foodId === food.id ? result : item))
          );
        }
        return result;
      } catch (err) {
        const parsed = handleApiError(err);
        if (
          parsed.message.toLowerCase().includes('already been swiped') &&
          direction === 'RIGHT'
        ) {
          return null;
        }
        if (direction === 'RIGHT') {
          setSelectedSwipes((prev) => prev.filter((item) => item.foodId !== food.id));
        }
        setActionError(parsed.message);
        return null;
      }
    },
    [customerId]
  );

  const resetSkipped = useCallback(() => {
    setSkippedFoodIds(new Set());
    setActionError(null);
  }, []);

  return {
    deck,
    selectedSwipes,
    restaurantsMap,
    categories,
    selectedCategory,
    setSelectedCategory,
    vegOnly,
    setVegOnly,
    isLoading,
    isSubmitting: false,
    error,
    actionError,
    clearActionError: () => setActionError(null),
    submitSwipe,
    resetSkipped,
    reload: loadDiscoveryData,
  };
}
