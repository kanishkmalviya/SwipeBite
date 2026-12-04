import type { LoginRequest, LoginResponse, RegisterRequest } from '../types/auth.types';
import type { UserResponse } from '../types/user.types';
import { API_ENDPOINTS } from './api/apiEndpoints';
import { axiosInstance } from './api/axiosInstance';

export const authService = {
  async login(payload: LoginRequest): Promise<LoginResponse> {
    const { data } = await axiosInstance.post<LoginResponse>(
      API_ENDPOINTS.AUTH.LOGIN,
      payload
    );
    return data;
  },

  async registerCustomer(payload: RegisterRequest): Promise<UserResponse> {
    const { data } = await axiosInstance.post<UserResponse>(
      API_ENDPOINTS.USERS.REGISTER_CUSTOMER,
      payload
    );
    return data;
  },

  async registerRestaurantOwner(payload: RegisterRequest): Promise<UserResponse> {
    const { data } = await axiosInstance.post<UserResponse>(
      API_ENDPOINTS.USERS.REGISTER_RESTAURANT,
      payload
    );
    return data;
  },

  async registerDeliveryPartner(payload: RegisterRequest): Promise<UserResponse> {
    const { data } = await axiosInstance.post<UserResponse>(
      API_ENDPOINTS.USERS.REGISTER_DELIVERY_PARTNER,
      payload
    );
    return data;
  },
};
