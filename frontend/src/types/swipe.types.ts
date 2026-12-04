export type SwipeDirection = 'RIGHT' | 'LEFT';

export interface SwipeRequest {
  customerId: number;
  foodId: number;
  restaurantId: number;
  swipeDirection: SwipeDirection;
}

export interface SwipeResponse {
  id: number | null;
  customerId: number;
  foodId: number;
  restaurantId: number;
  swipeDirection: SwipeDirection;
  createdAt: string | null;
}
