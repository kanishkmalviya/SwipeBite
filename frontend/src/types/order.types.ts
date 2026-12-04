export interface OrderItemRequest {
  foodId: number;
  quantity: number;
}

export interface OrderRequest {
  customerId: number;
  restaurantId: number;
  deliveryAddress: string;
  items: OrderItemRequest[];
}

export interface OrderItemResponse {
  id: number;
  foodId: number;
  foodName: string;
  price: number;
  quantity: number;
  subtotal: number;
}

export interface OrderResponse {
  id: number;
  customerId: number;
  restaurantId: number;
  totalAmount: number;
  orderStatus: string;
  paymentStatus: string;
  deliveryAddress: string;
  createdAt: string;
  items: OrderItemResponse[];
}

export interface OrderStatusUpdateRequest {
  orderStatus: string;
}

export interface CartItem {
  food: {
    id: number;
    restaurantId: number;
    foodName: string;
    price: number;
    imageUrl: string;
    category: string;
    vegetarian: boolean;
    available: boolean;
  };
  quantity: number;
}
