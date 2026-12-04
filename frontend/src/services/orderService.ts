import type {
  OrderRequest,
  OrderResponse,
  OrderStatusUpdateRequest,
} from '../types/order.types';
import { API_ENDPOINTS } from './api/apiEndpoints';
import { axiosInstance } from './api/axiosInstance';

export const orderService = {
  async createOrder(payload: OrderRequest): Promise<OrderResponse> {
    const { data } = await axiosInstance.post<OrderResponse>(
      API_ENDPOINTS.ORDERS.BASE,
      payload
    );
    return data;
  },

  async getOrderById(id: number): Promise<OrderResponse> {
    const { data } = await axiosInstance.get<OrderResponse>(
      API_ENDPOINTS.ORDERS.BY_ID(id)
    );
    return data;
  },

  async getCustomerOrders(customerId: number): Promise<OrderResponse[]> {
    const { data } = await axiosInstance.get<OrderResponse[]>(
      API_ENDPOINTS.ORDERS.BY_CUSTOMER(customerId)
    );
    return data;
  },

  async getRestaurantOrders(restaurantId: number): Promise<OrderResponse[]> {
    const { data } = await axiosInstance.get<OrderResponse[]>(
      API_ENDPOINTS.ORDERS.BY_RESTAURANT(restaurantId)
    );
    return data;
  },

  async updateOrderStatus(
    id: number,
    payload: OrderStatusUpdateRequest
  ): Promise<OrderResponse> {
    const { data } = await axiosInstance.put<OrderResponse>(
      API_ENDPOINTS.ORDERS.UPDATE_STATUS(id),
      payload
    );
    return data;
  },

  async cancelOrder(id: number): Promise<string> {
    const { data } = await axiosInstance.put<string>(API_ENDPOINTS.ORDERS.CANCEL(id));
    return data;
  },
};
