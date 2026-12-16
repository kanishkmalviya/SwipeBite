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
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  currency?: string | null;
  failureReason?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RazorpayOrderResponse {
  paymentId: number;
  orderId: number;
  razorpayOrderId: string;
  razorpayKeyId: string;
  amountInPaise: number;
  currency: string;
  paymentStatus: string;
}

export interface RazorpayVerifyRequest {
  orderId: number;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}

export interface PaymentFailureRequest {
  orderId: number;
  razorpayOrderId?: string;
  reason?: string;
}
