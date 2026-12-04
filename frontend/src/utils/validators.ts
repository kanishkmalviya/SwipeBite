import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters'),
  email: z.string().trim().email('Please enter a valid email address'),
  mobileNumber: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{8,15}$/, 'Enter a valid mobile number (8-15 digits)'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  email: z.string().trim().email('Please enter a valid email address'),
  mobileNumber: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{8,15}$/, 'Enter a valid mobile number'),
});

export const addressSchema = z.object({
  houseNumber: z.string().trim().min(1, 'House / flat number is required'),
  street: z.string().trim().min(1, 'Street is required'),
  area: z.string().trim().min(1, 'Area / locality is required'),
  city: z.string().trim().min(1, 'City is required'),
  state: z.string().trim().min(1, 'State is required'),
  pincode: z
    .string()
    .trim()
    .regex(/^[0-9]{4,10}$/, 'Enter a valid pincode'),
  addressType: z.string().trim().min(1, 'Address type is required'),
  default: z.boolean(),
});

export const checkoutSchema = z.object({
  deliveryAddress: z
    .string()
    .trim()
    .min(10, 'Please enter a complete delivery address (at least 10 characters)'),
});

export const restaurantSchema = z.object({
  restaurantName: z.string().trim().min(2, 'Restaurant name is required'),
  email: z.string().trim().email('Valid email is required'),
  phoneNumber: z.string().trim().min(8, 'Phone number is required'),
  cuisineType: z.string().trim().min(2, 'Cuisine type is required'),
  description: z.string().trim().min(5, 'Description is required'),
});

export const foodItemSchema = z.object({
  restaurantId: z.number().int().positive('Select a valid restaurant'),
  foodName: z.string().trim().min(2, 'Food name is required'),
  description: z.string().trim().min(4, 'Description is required'),
  price: z.number().positive('Price must be greater than zero'),
  category: z.string().trim().min(2, 'Category is required'),
  imageUrl: z.string().trim(),
  vegetarian: z.boolean(),
  available: z.boolean(),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
export type ProfileUpdateFormValues = z.infer<typeof profileUpdateSchema>;
export type AddressFormValues = z.infer<typeof addressSchema>;
export type CheckoutFormValues = z.infer<typeof checkoutSchema>;
export type RestaurantFormValues = z.infer<typeof restaurantSchema>;
export type FoodItemFormValues = z.infer<typeof foodItemSchema>;
