export type PaymentStatusUpdateValue = 'SUCCESS' | 'FAILED';

export interface PaymentRequest {
  orderId: number;
  customerId: number;
  amount: number;
  paymentMethod: string;
}

export interface PaymentResponse {
  id: number;
  orderId: number;
  customerId: number;
  amount: number;
  paymentMethod: string;
  paymentStatus: string;
  transactionId: string | null;
  createdAt: string;
  updatedAt: string;
}
