import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { FoodItemResponse } from '../types/food.types';
import type { CartItem } from '../types/order.types';
import { clearStoredCart, getStoredCart, setStoredCart } from '../utils/storage';

export interface CartConflict {
  food: FoodItemResponse;
  quantity: number;
  currentRestaurantId: number;
}

export interface CartContextValue {
  items: CartItem[];
  restaurantId: number | null;
  totalItems: number;
  subtotal: number;
  pendingConflict: CartConflict | null;
  addToCart: (food: FoodItemResponse, quantity?: number) => boolean;
  confirmReplaceCart: () => void;
  dismissConflict: () => void;
  updateQuantity: (foodId: number, quantity: number) => void;
  removeFromCart: (foodId: number) => void;
  clearCart: () => void;
}

export const CartContext = createContext<CartContextValue | null>(null);

function toCartFood(food: FoodItemResponse): CartItem['food'] {
  return {
    id: food.id,
    restaurantId: food.restaurantId,
    foodName: food.foodName,
    price: food.price,
    imageUrl: food.imageUrl,
    category: food.category,
    vegetarian: food.vegetarian,
    available: food.available,
  };
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState(() => getStoredCart());
  const [pendingConflict, setPendingConflict] = useState<CartConflict | null>(null);

  useEffect(() => {
    setStoredCart(cart);
  }, [cart]);

  const addToCart = useCallback(
    (food: FoodItemResponse, quantity = 1): boolean => {
      if (!food.available) return false;
      if (
        cart.restaurantId !== null &&
        cart.items.length > 0 &&
        cart.restaurantId !== food.restaurantId
      ) {
        setPendingConflict({
          food,
          quantity,
          currentRestaurantId: cart.restaurantId,
        });
        return false;
      }

      setCart((prev) => {
        const existing = prev.items.find((item) => item.food.id === food.id);
        if (existing) {
          return {
            restaurantId: food.restaurantId,
            items: prev.items.map((item) =>
              item.food.id === food.id
                ? { ...item, quantity: item.quantity + quantity }
                : item
            ),
          };
        }
        return {
          restaurantId: food.restaurantId,
          items: [...prev.items, { food: toCartFood(food), quantity }],
        };
      });
      return true;
    },
    [cart.restaurantId, cart.items.length]
  );

  const confirmReplaceCart = useCallback(() => {
    if (!pendingConflict) return;
    const { food, quantity } = pendingConflict;
    setCart({
      restaurantId: food.restaurantId,
      items: [{ food: toCartFood(food), quantity }],
    });
    setPendingConflict(null);
  }, [pendingConflict]);

  const dismissConflict = useCallback(() => {
    setPendingConflict(null);
  }, []);

  const updateQuantity = useCallback((foodId: number, quantity: number) => {
    setCart((prev) => {
      if (quantity <= 0) {
        const remaining = prev.items.filter((item) => item.food.id !== foodId);
        return {
          restaurantId: remaining.length > 0 ? prev.restaurantId : null,
          items: remaining,
        };
      }
      return {
        ...prev,
        items: prev.items.map((item) =>
          item.food.id === foodId ? { ...item, quantity } : item
        ),
      };
    });
  }, []);

  const removeFromCart = useCallback((foodId: number) => {
    setCart((prev) => {
      const remaining = prev.items.filter((item) => item.food.id !== foodId);
      return {
        restaurantId: remaining.length > 0 ? prev.restaurantId : null,
        items: remaining,
      };
    });
  }, []);

  const clearCart = useCallback(() => {
    clearStoredCart();
    setCart({ restaurantId: null, items: [] });
  }, []);

  const totalItems = useMemo(
    () => cart.items.reduce((sum, item) => sum + item.quantity, 0),
    [cart.items]
  );

  const subtotal = useMemo(
    () => cart.items.reduce((sum, item) => sum + item.food.price * item.quantity, 0),
    [cart.items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items: cart.items,
      restaurantId: cart.restaurantId,
      totalItems,
      subtotal,
      pendingConflict,
      addToCart,
      confirmReplaceCart,
      dismissConflict,
      updateQuantity,
      removeFromCart,
      clearCart,
    }),
    [
      cart.items,
      cart.restaurantId,
      totalItems,
      subtotal,
      pendingConflict,
      addToCart,
      confirmReplaceCart,
      dismissConflict,
      updateQuantity,
      removeFromCart,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
