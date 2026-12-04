export interface FoodItemRequest {
  restaurantId: number;
  foodName: string;
  description: string;
  price: number;
  category: string;
  imageUrl: string;
  vegetarian: boolean;
  available: boolean;
}

export interface FoodItemResponse {
  id: number;
  restaurantId: number;
  foodName: string;
  description: string;
  price: number;
  category: string;
  imageUrl: string;
  vegetarian: boolean;
  available: boolean;
  createdAt: string;
  updatedAt: string;
}
