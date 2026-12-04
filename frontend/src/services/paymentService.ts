import type {
  PaymentRequest,
  PaymentResponse,
  PaymentStatusUpdateValue,
} from '../types/payment.types';
import { API_ENDPOINTS } from './api/apiEndpoints';
import { axiosInstance } from './api/axiosInstance';

export const paymentService = {
  async createPayment(payload: PaymentRequest): Promise<PaymentResponse> {
    const { data } = await axiosInstance.post<PaymentResponse>(
      API_ENDPOINTS.PAYMENTS.BASE,
      payload
    );
    return data;
  },

  async getPaymentById(id: number): Promise<PaymentResponse> {
    const { data } = await axiosInstance.get<PaymentResponse>(
      API_ENDPOINTS.PAYMENTS.BY_ID(id)
    );
    return data;
  },

  async getPaymentByOrderId(orderId: number): Promise<PaymentResponse> {
    const { data } = await axiosInstance.get<PaymentResponse>(
      API_ENDPOINTS.PAYMENTS.BY_ORDER(orderId)
    );
    return data;
  },

  async getCustomerPayments(customerId: number): Promise<PaymentResponse[]> {
    const { data } = await axiosInstance.get<PaymentResponse[]>(
      API_ENDPOINTS.PAYMENTS.BY_CUSTOMER(customerId)
    );
    return data;
  },

  async updatePaymentStatus(
    id: number,
    status: PaymentStatusUpdateValue
  ): Promise<PaymentResponse> {
    const { data } = await axiosInstance.put<PaymentResponse>(
      API_ENDPOINTS.PAYMENTS.UPDATE_STATUS(id),
      null,
      { params: { status } }
    );
    return data;
  },
};
