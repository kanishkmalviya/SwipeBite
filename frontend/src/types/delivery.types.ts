export type DeliveryStatus =
  | 'PENDING'
  | 'ASSIGNED'
  | 'PICKED_UP'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'FAILED';

export type PartnerDeliveryStatusUpdate =
  | 'PICKED_UP'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'FAILED';

export interface DeliveryRequest {
  orderId: number;
  customerId: number;
  deliveryPartnerId?: number | null;
  pickupAddress: string;
  deliveryAddress: string;
}

export interface DeliveryResponse {
  id: number;
  orderId: number;
  customerId: number;
  deliveryPartnerId: number | null;
  deliveryStatus: DeliveryStatus;
  pickupAddress: string;
  deliveryAddress: string;
  assignedAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DeliveryLocationRequest {
  deliveryId: number;
  deliveryPartnerId: number;
  latitude: number;
  longitude: number;
}

export interface DeliveryLocationResponse {
  id: number;
  deliveryId: number;
  deliveryPartnerId: number;
  latitude: number;
  longitude: number;
  recordedAt: string;
}

export interface NotificationResponse {
  id: number;
  userId: number;
  title: string;
  message: string;
  notificationType: string;
  referenceId: number | null;
  isRead?: boolean;
  read?: boolean;
  createdAt: string;
}
