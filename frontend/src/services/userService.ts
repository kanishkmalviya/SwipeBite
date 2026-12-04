import type {
  AddressRequest,
  AddressResponse,
  UserResponse,
  UserUpdateRequest,
} from '../types/user.types';
import { API_ENDPOINTS } from './api/apiEndpoints';
import { axiosInstance } from './api/axiosInstance';

export const userService = {
  async getUserById(id: number): Promise<UserResponse> {
    const { data } = await axiosInstance.get<UserResponse>(API_ENDPOINTS.USERS.BY_ID(id));
    return data;
  },

  async updateUser(id: number, payload: UserUpdateRequest): Promise<UserResponse> {
    const { data } = await axiosInstance.put<UserResponse>(
      API_ENDPOINTS.USERS.BY_ID(id),
      payload
    );
    return data;
  },

  async getAddresses(userId: number): Promise<AddressResponse[]> {
    const { data } = await axiosInstance.get<AddressResponse[]>(
      API_ENDPOINTS.USERS.ADDRESSES(userId)
    );
    return data;
  },

  async addAddress(userId: number, payload: AddressRequest): Promise<AddressResponse> {
    const { data } = await axiosInstance.post<AddressResponse>(
      API_ENDPOINTS.USERS.ADDRESSES(userId),
      payload
    );
    return data;
  },

  async updateAddress(
    userId: number,
    addressId: number,
    payload: AddressRequest
  ): Promise<AddressResponse> {
    const { data } = await axiosInstance.put<AddressResponse>(
      API_ENDPOINTS.USERS.ADDRESS_BY_ID(userId, addressId),
      payload
    );
    return data;
  },

  async deleteAddress(userId: number, addressId: number): Promise<void> {
    await axiosInstance.delete(API_ENDPOINTS.USERS.ADDRESS_BY_ID(userId, addressId));
  },
};
