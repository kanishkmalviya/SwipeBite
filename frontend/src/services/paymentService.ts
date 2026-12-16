import type {
  PaymentFailureRequest,
  PaymentRequest,
  PaymentResponse,
  PaymentStatusUpdateValue,
  RazorpayOrderResponse,
  RazorpayVerifyRequest,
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

  async createRazorpayOrder(
    payload: PaymentRequest
  ): Promise<RazorpayOrderResponse> {
    const { data } = await axiosInstance.post<RazorpayOrderResponse>(
      API_ENDPOINTS.PAYMENTS.RAZORPAY_CREATE_ORDER,
      payload
    );
    return data;
  },

  async verifyRazorpayPayment(
    payload: RazorpayVerifyRequest
  ): Promise<PaymentResponse> {
    const { data } = await axiosInstance.post<PaymentResponse>(
      API_ENDPOINTS.PAYMENTS.RAZORPAY_VERIFY,
      payload
    );
    return data;
  },

  async recordRazorpayFailure(
    payload: PaymentFailureRequest
  ): Promise<PaymentResponse> {
    const { data } = await axiosInstance.post<PaymentResponse>(
      API_ENDPOINTS.PAYMENTS.RAZORPAY_FAILURE,
      payload
    );
    return data;
  },
};
