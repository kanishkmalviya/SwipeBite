import type { UserRole } from './auth.types';

export interface UserResponse {
  id: number;
  name: string;
  email: string;
  mobileNumber: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface UserUpdateRequest {
  name: string;
  email: string;
  mobileNumber: string;
  password?: string;
}

export interface AddressRequest {
  houseNumber: string;
  street: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  addressType: string;
  default: boolean;
}

export interface AddressResponse {
  id: number;
  houseNumber: string;
  street: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  addressType: string;
  default?: boolean;
  isDefault?: boolean;
}
