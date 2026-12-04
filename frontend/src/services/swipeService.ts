import type { SwipeRequest, SwipeResponse } from '../types/swipe.types';
import { API_ENDPOINTS } from './api/apiEndpoints';
import { axiosInstance } from './api/axiosInstance';

export const swipeService = {
  async createSwipe(payload: SwipeRequest): Promise<SwipeResponse> {
    const { data } = await axiosInstance.post<SwipeResponse>(
      API_ENDPOINTS.SWIPES.BASE,
      payload
    );
    return data;
  },

  async getCustomerSwipes(customerId: number): Promise<SwipeResponse[]> {
    const { data } = await axiosInstance.get<SwipeResponse[]>(
      API_ENDPOINTS.SWIPES.BY_CUSTOMER(customerId)
    );
    return data;
  },

  async getSelectedFoods(customerId: number): Promise<SwipeResponse[]> {
    const { data } = await axiosInstance.get<SwipeResponse[]>(
      API_ENDPOINTS.SWIPES.SELECTED(customerId)
    );
    return data;
  },

  async deleteSwipe(id: number): Promise<void> {
    await axiosInstance.delete(API_ENDPOINTS.SWIPES.BY_ID(id));
  },
};
