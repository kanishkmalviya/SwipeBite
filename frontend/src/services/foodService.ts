import type { FoodItemRequest, FoodItemResponse } from '../types/food.types';
import { API_ENDPOINTS } from './api/apiEndpoints';
import { axiosInstance } from './api/axiosInstance';
import { cachedGet, invalidateCacheByPrefix } from './api/requestCache';

const CACHE_PREFIX = 'foods:';

export const foodService = {
  async getAllFoodItems(): Promise<FoodItemResponse[]> {
    return cachedGet(`${CACHE_PREFIX}all`, async () => {
      const { data } = await axiosInstance.get<FoodItemResponse[]>(API_ENDPOINTS.FOODS.BASE);
      return data;
    });
  },

  async getFoodById(id: number): Promise<FoodItemResponse> {
    return cachedGet(`${CACHE_PREFIX}id:${id}`, async () => {
      const { data } = await axiosInstance.get<FoodItemResponse>(
        API_ENDPOINTS.FOODS.BY_ID(id)
      );
      return data;
    });
  },

  async getFoodByRestaurantId(restaurantId: number): Promise<FoodItemResponse[]> {
    return cachedGet(`${CACHE_PREFIX}restaurant:${restaurantId}`, async () => {
      const { data } = await axiosInstance.get<FoodItemResponse[]>(
        API_ENDPOINTS.FOODS.BY_RESTAURANT(restaurantId)
      );
      return data;
    });
  },

  async addFoodItem(payload: FoodItemRequest): Promise<FoodItemResponse> {
    const { data } = await axiosInstance.post<FoodItemResponse>(
      API_ENDPOINTS.FOODS.BASE,
      payload
    );
    invalidateCacheByPrefix(CACHE_PREFIX);
    return data;
  },

  async updateFoodItem(id: number, payload: FoodItemRequest): Promise<FoodItemResponse> {
    const { data } = await axiosInstance.put<FoodItemResponse>(
      API_ENDPOINTS.FOODS.BY_ID(id),
      payload
    );
    invalidateCacheByPrefix(CACHE_PREFIX);
    return data;
  },

  async updateAvailability(id: number, available: boolean): Promise<FoodItemResponse> {
    const { data } = await axiosInstance.patch<FoodItemResponse>(
      API_ENDPOINTS.FOODS.AVAILABILITY(id),
      null,
      { params: { available } }
    );
    invalidateCacheByPrefix(CACHE_PREFIX);
    return data;
  },

  async deleteFoodItem(id: number): Promise<void> {
    await axiosInstance.delete(API_ENDPOINTS.FOODS.BY_ID(id));
    invalidateCacheByPrefix(CACHE_PREFIX);
  },
};
