import type {
  DeliveryLocationRequest,
  DeliveryLocationResponse,
  DeliveryRequest,
  DeliveryResponse,
  PartnerDeliveryStatusUpdate,
} from '../types/delivery.types';
import { API_ENDPOINTS } from './api/apiEndpoints';
import { axiosInstance } from './api/axiosInstance';

export const deliveryService = {
  async createDelivery(payload: DeliveryRequest): Promise<DeliveryResponse> {
    const { data } = await axiosInstance.post<DeliveryResponse>(
      API_ENDPOINTS.DELIVERIES.BASE,
      payload
    );
    return data;
  },

  async getDeliveryById(id: number): Promise<DeliveryResponse> {
    const { data } = await axiosInstance.get<DeliveryResponse>(
      API_ENDPOINTS.DELIVERIES.BY_ID(id)
    );
    return data;
  },

  async getDeliveryByOrderId(orderId: number): Promise<DeliveryResponse> {
    const { data } = await axiosInstance.get<DeliveryResponse>(
      API_ENDPOINTS.DELIVERIES.BY_ORDER(orderId)
    );
    return data;
  },

  async getCustomerDeliveries(customerId: number): Promise<DeliveryResponse[]> {
    const { data } = await axiosInstance.get<DeliveryResponse[]>(
      API_ENDPOINTS.DELIVERIES.BY_CUSTOMER(customerId)
    );
    return data;
  },

  async getPartnerDeliveries(partnerId: number): Promise<DeliveryResponse[]> {
    const { data } = await axiosInstance.get<DeliveryResponse[]>(
      API_ENDPOINTS.DELIVERIES.BY_PARTNER(partnerId)
    );
    return data;
  },

  async assignDeliveryPartner(
    id: number,
    partnerId: number
  ): Promise<DeliveryResponse> {
    const { data } = await axiosInstance.put<DeliveryResponse>(
      API_ENDPOINTS.DELIVERIES.ASSIGN(id, partnerId)
    );
    return data;
  },

  async updateDeliveryStatus(
    id: number,
    status: PartnerDeliveryStatusUpdate
  ): Promise<DeliveryResponse> {
    const { data } = await axiosInstance.put<DeliveryResponse>(
      API_ENDPOINTS.DELIVERIES.UPDATE_STATUS(id),
      null,
      { params: { status } }
    );
    return data;
  },

  async updateLocation(
    payload: DeliveryLocationRequest
  ): Promise<DeliveryLocationResponse> {
    const { data } = await axiosInstance.post<DeliveryLocationResponse>(
      API_ENDPOINTS.DELIVERY_LOCATIONS.BASE,
      payload
    );
    return data;
  },

  async getLatestLocation(deliveryId: number): Promise<DeliveryLocationResponse> {
    const { data } = await axiosInstance.get<DeliveryLocationResponse>(
      API_ENDPOINTS.DELIVERY_LOCATIONS.LATEST(deliveryId)
    );
    return data;
  },

  async getLocationHistory(deliveryId: number): Promise<DeliveryLocationResponse[]> {
    const { data } = await axiosInstance.get<DeliveryLocationResponse[]>(
      API_ENDPOINTS.DELIVERY_LOCATIONS.HISTORY(deliveryId)
    );
    return data;
  },
};
