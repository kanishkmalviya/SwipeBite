export type DayOfWeek =
  | 'MONDAY'
  | 'TUESDAY'
  | 'WEDNESDAY'
  | 'THURSDAY'
  | 'FRIDAY'
  | 'SATURDAY'
  | 'SUNDAY';

export interface RestaurantRequest {
  restaurantName: string;
  ownerId: number;
  email: string;
  phoneNumber: string;
  cuisineType: string;
  description: string;
}

export interface RestaurantResponse {
  id: number;
  restaurantName: string;
  ownerId: number;
  email: string;
  phoneNumber: string;
  cuisineType: string;
  description: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface RestaurantAddressRequest {
  houseNumber: string;
  street: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
}

export interface RestaurantAddressResponse {
  id: number;
  restaurantId: number;
  houseNumber: string;
  street: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
}

export interface RestaurantHoursRequest {
  dayOfWeek: DayOfWeek;
  openingTime: string;
  closingTime: string;
  closed: boolean;
}

export interface RestaurantHoursResponse {
  id: number;
  restaurantId: number;
  dayOfWeek: DayOfWeek;
  openingTime: string;
  closingTime: string;
  closed: boolean;
}
