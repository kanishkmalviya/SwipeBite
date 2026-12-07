import { axiosInstance } from './api/axiosInstance';
import { API_ENDPOINTS } from './api/apiEndpoints';
import type { DeliveryResponse } from '../types/delivery.types';
import type { FoodItemResponse } from '../types/food.types';
import type { OrderResponse } from '../types/order.types';
import type { PaymentResponse } from '../types/payment.types';
import type { RestaurantResponse } from '../types/restaurant.types';
import type { UserResponse, UserUpdateRequest } from '../types/user.types';

export interface AdminUserResponse extends UserResponse {
  status?: string;
}

export interface AdminAuditLogResponse {
  id: number;
  adminId: number | null;
  action: string;
  targetEntityType: string;
  targetEntityId: number | null;
  details: string | null;
  createdAt: string;
}

export const adminService = {
  async getUsers(params?: { role?: string; status?: string; search?: string }): Promise<AdminUserResponse[]> {
    const { data } = await axiosInstance.get<AdminUserResponse[]>(API_ENDPOINTS.ADMIN.USERS, { params });
    return data;
  },

  async updateUserStatus(id: number, status: 'ACTIVE' | 'BLOCKED' | 'INACTIVE'): Promise<AdminUserResponse> {
    const { data } = await axiosInstance.patch<AdminUserResponse>(API_ENDPOINTS.ADMIN.USER_STATUS(id), { status });
    return data;
  },

  async getRestaurants(params?: { status?: string; search?: string }): Promise<RestaurantResponse[]> {
    const { data } = await axiosInstance.get<RestaurantResponse[]>(API_ENDPOINTS.ADMIN.RESTAURANTS, { params });
    return data;
  },

  async updateRestaurantStatus(id: number, status: string): Promise<RestaurantResponse> {
    const { data } = await axiosInstance.patch<RestaurantResponse>(API_ENDPOINTS.ADMIN.RESTAURANT_STATUS(id), { status });
    return data;
  },

  async getFoods(params?: { restaurantId?: number; available?: boolean; search?: string }): Promise<FoodItemResponse[]> {
    const { data } = await axiosInstance.get<FoodItemResponse[]>(API_ENDPOINTS.ADMIN.FOODS, { params });
    return data;
  },

  async updateFoodAvailability(id: number, available: boolean): Promise<FoodItemResponse> {
    const { data } = await axiosInstance.patch<FoodItemResponse>(API_ENDPOINTS.ADMIN.FOOD_AVAILABILITY(id), { available });
    return data;
  },

  async deleteFood(id: number): Promise<void> {
    await axiosInstance.delete(API_ENDPOINTS.ADMIN.FOOD_BY_ID(id));
  },

  async getOrders(params?: {
    orderStatus?: string;
    paymentStatus?: string;
    restaurantId?: number;
    customerId?: number;
  }): Promise<OrderResponse[]> {
    const { data } = await axiosInstance.get<OrderResponse[]>(API_ENDPOINTS.ADMIN.ORDERS, { params });
    return data;
  },

  async getPayments(params?: { paymentStatus?: string; orderId?: number }): Promise<PaymentResponse[]> {
    const { data } = await axiosInstance.get<PaymentResponse[]>(API_ENDPOINTS.ADMIN.PAYMENTS, { params });
    return data;
  },

  async getDeliveries(params?: { deliveryStatus?: string; partnerId?: number }): Promise<DeliveryResponse[]> {
    const { data } = await axiosInstance.get<DeliveryResponse[]>(API_ENDPOINTS.ADMIN.DELIVERIES, { params });
    return data;
  },

  async getAdminProfile(): Promise<AdminUserResponse> {
    const { data } = await axiosInstance.get<AdminUserResponse>(API_ENDPOINTS.ADMIN.PROFILE);
    return data;
  },

  async updateAdminProfile(payload: UserUpdateRequest): Promise<AdminUserResponse> {
    const { data } = await axiosInstance.put<AdminUserResponse>(API_ENDPOINTS.ADMIN.PROFILE, payload);
    return data;
  },

  async changePassword(payload: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }): Promise<{ message: string }> {
    const { data } = await axiosInstance.put<{ message: string }>(
      API_ENDPOINTS.ADMIN.CHANGE_PASSWORD,
      payload
    );
    return data;
  },

  async getAuditLogs(): Promise<AdminAuditLogResponse[]> {
    const { data } = await axiosInstance.get<AdminAuditLogResponse[]>(API_ENDPOINTS.ADMIN.AUDIT_LOGS);
    return data;
  },
};
