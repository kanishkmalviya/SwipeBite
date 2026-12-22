import type {
  RestaurantAddressRequest,
  RestaurantAddressResponse,
  RestaurantHoursRequest,
  RestaurantHoursResponse,
  RestaurantRequest,
  RestaurantResponse,
} from '../types/restaurant.types';
import { API_ENDPOINTS } from './api/apiEndpoints';
import { axiosInstance } from './api/axiosInstance';
import { cachedGet, invalidateCacheByPrefix } from './api/requestCache';

const CACHE_PREFIX = 'restaurants:';

export const restaurantService = {
  async getAllRestaurants(): Promise<RestaurantResponse[]> {
    return cachedGet(`${CACHE_PREFIX}all`, async () => {
      const { data } = await axiosInstance.get<RestaurantResponse[]>(
        API_ENDPOINTS.RESTAURANTS.BASE
      );
      return data;
    });
  },

  async getRestaurantById(id: number): Promise<RestaurantResponse> {
    return cachedGet(`${CACHE_PREFIX}id:${id}`, async () => {
      const { data } = await axiosInstance.get<RestaurantResponse>(
        API_ENDPOINTS.RESTAURANTS.BY_ID(id)
      );
      return data;
    });
  },

  async registerRestaurant(payload: RestaurantRequest): Promise<RestaurantResponse> {
    const { data } = await axiosInstance.post<RestaurantResponse>(
      API_ENDPOINTS.RESTAURANTS.REGISTER,
      payload
    );
    invalidateCacheByPrefix(CACHE_PREFIX);
    return data;
  },

  async updateRestaurant(
    id: number,
    payload: RestaurantRequest
  ): Promise<RestaurantResponse> {
    const { data } = await axiosInstance.put<RestaurantResponse>(
      API_ENDPOINTS.RESTAURANTS.BY_ID(id),
      payload
    );
    invalidateCacheByPrefix(CACHE_PREFIX);
    return data;
  },

  async getAddress(restaurantId: number): Promise<RestaurantAddressResponse> {
    const { data } = await axiosInstance.get<RestaurantAddressResponse>(
      API_ENDPOINTS.RESTAURANTS.ADDRESS(restaurantId)
    );
    return data;
  },

  async addAddress(
    restaurantId: number,
    payload: RestaurantAddressRequest
  ): Promise<RestaurantAddressResponse> {
    const { data } = await axiosInstance.post<RestaurantAddressResponse>(
      API_ENDPOINTS.RESTAURANTS.ADDRESS(restaurantId),
      payload
    );
    return data;
  },

  async updateAddress(
    restaurantId: number,
    payload: RestaurantAddressRequest
  ): Promise<RestaurantAddressResponse> {
    const { data } = await axiosInstance.put<RestaurantAddressResponse>(
      API_ENDPOINTS.RESTAURANTS.ADDRESS(restaurantId),
      payload
    );
    return data;
  },

  async getHours(restaurantId: number): Promise<RestaurantHoursResponse[]> {
    const { data } = await axiosInstance.get<RestaurantHoursResponse[]>(
      API_ENDPOINTS.RESTAURANTS.HOURS(restaurantId)
    );
    return data;
  },

  async addHours(
    restaurantId: number,
    payload: RestaurantHoursRequest
  ): Promise<RestaurantHoursResponse> {
    const { data } = await axiosInstance.post<RestaurantHoursResponse>(
      API_ENDPOINTS.RESTAURANTS.HOURS(restaurantId),
      payload
    );
    return data;
  },

  async updateHours(
    restaurantId: number,
    hoursId: number,
    payload: RestaurantHoursRequest
  ): Promise<RestaurantHoursResponse> {
    const { data } = await axiosInstance.put<RestaurantHoursResponse>(
      API_ENDPOINTS.RESTAURANTS.HOUR_BY_ID(restaurantId, hoursId),
      payload
    );
    return data;
  },

  async deleteHours(restaurantId: number, hoursId: number): Promise<void> {
    await axiosInstance.delete(
      API_ENDPOINTS.RESTAURANTS.HOUR_BY_ID(restaurantId, hoursId)
    );
  },
};
