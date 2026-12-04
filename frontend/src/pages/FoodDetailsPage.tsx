import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { ErrorState } from '../components/common/ErrorState';
import { Loader } from '../components/common/Loader';
import { FoodDetails } from '../components/food/FoodDetails';
import { useApp } from '../context/AppContext';
import { useCart } from '../context/CartContext';
import { useAuth } from '../hooks/useAuth';
import { handleApiError } from '../services/api/apiErrorHandler';
import { foodService } from '../services/foodService';
import { restaurantService } from '../services/restaurantService';
import type { FoodItemResponse } from '../types/food.types';
import type {
  RestaurantAddressResponse,
  RestaurantHoursResponse,
  RestaurantResponse,
} from '../types/restaurant.types';

export function FoodDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { session } = useAuth();
  const { addToCart } = useCart();
  const { showToast } = useApp();

  const [food, setFood] = useState<FoodItemResponse | null>(null);
  const [restaurant, setRestaurant] = useState<RestaurantResponse | null>(null);
  const [address, setAddress] = useState<RestaurantAddressResponse | null>(null);
  const [hours, setHours] = useState<RestaurantHoursResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const foodId = Number(id);

  const loadDetails = useCallback(async () => {
    if (!Number.isFinite(foodId) || foodId <= 0) {
      setError('Invalid food item ID.');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const foodData = await foodService.getFoodById(foodId);
      setFood(foodData);

      if (session?.role === 'CUSTOMER' || session?.role === 'RESTAURANT') {
        const [restRes, addrRes, hoursRes] = await Promise.allSettled([
          restaurantService.getRestaurantById(foodData.restaurantId),
          restaurantService.getAddress(foodData.restaurantId),
          restaurantService.getHours(foodData.restaurantId),
        ]);

        if (restRes.status === 'fulfilled') setRestaurant(restRes.value);
        if (addrRes.status === 'fulfilled') setAddress(addrRes.value);
        if (hoursRes.status === 'fulfilled') setHours(hoursRes.value);
      }
    } catch (err) {
      setError(handleApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, [foodId, session?.role]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  const handleAddToCart = () => {
    if (!food) return;
    const added = addToCart(food, 1);
    if (added) {
      setAddedFeedback(true);
      showToast(`${food.foodName} added to cart`, 'success');
      window.setTimeout(() => setAddedFeedback(false), 1800);
    }
  };

  if (isLoading) {
    return <Loader fullPage label="Loading dish details..." />;
  }

  if (error || !food) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <ErrorState
          title="Unable to load dish"
          message={error ?? 'Dish could not be found.'}
          onRetry={loadDetails}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(-1)}
          leftIcon={<ArrowLeft className="h-4 w-4" />}
        >
          Back
        </Button>
      </div>

      <FoodDetails
        food={food}
        restaurant={restaurant}
        restaurantAddress={address}
        restaurantHours={hours}
        isCustomer={session?.role === 'CUSTOMER'}
        onAddToCart={handleAddToCart}
        addedFeedback={addedFeedback}
      />
    </div>
  );
}
