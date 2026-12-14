import { useCallback, useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Store,
  Trash2,
  Truck,
  Utensils,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useLocation } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { Input } from '../components/common/Input';
import { Loader } from '../components/common/Loader';
import { Modal } from '../components/common/Modal';
import { StatusBadge } from '../components/common/StatusBadge';
import { RestaurantAnalyticsSection } from '../components/restaurant/RestaurantAnalyticsSection';
import { useApp } from '../context/AppContext';
import { useAuth } from '../hooks/useAuth';
import { useRealtime } from '../hooks/useRealtime';
import { handleApiError } from '../services/api/apiErrorHandler';
import { deliveryService } from '../services/deliveryService';
import { foodService } from '../services/foodService';
import { orderService } from '../services/orderService';
import { restaurantService } from '../services/restaurantService';
import type { DeliveryResponse } from '../types/delivery.types';
import type { FoodItemResponse } from '../types/food.types';
import type { OrderResponse } from '../types/order.types';
import type { RestaurantResponse } from '../types/restaurant.types';
import { formatCurrency, formatDateTime } from '../utils/formatters';
import {
  foodItemSchema,
  restaurantSchema,
  type FoodItemFormValues,
  type RestaurantFormValues,
} from '../utils/validators';

const MENU_CAROUSEL_SIZE = 3;

const RESTAURANT_ORDER_STATUS_OPTIONS = [
  'PREPARING',
  'PREPARED',
  'READY',
  'CANCELLED',
] as const;

export function RestaurantDashboardPage() {
  const { session } = useAuth();
  const { showToast } = useApp();
  const location = useLocation();

  const [restaurants, setRestaurants] = useState<RestaurantResponse[]>([]);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<number | null>(null);
  const [menuItems, setMenuItems] = useState<FoodItemResponse[]>([]);
  const [menuCarouselIndex, setMenuCarouselIndex] = useState(0);
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [deliveriesByOrder, setDeliveriesByOrder] = useState<
    Record<number, DeliveryResponse>
  >({});
  const [partnerIdInputs, setPartnerIdInputs] = useState<Record<number, string>>({});
  const [deliveryPartners, setDeliveryPartners] = useState<Array<{ id: number; name: string; email: string }>>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRegRestaurantOpen, setIsRegRestaurantOpen] = useState(false);
  const [isAddFoodOpen, setIsAddFoodOpen] = useState(false);
  const [viewingFood, setViewingFood] = useState<FoodItemResponse | null>(null);
  const [isEditingFood, setIsEditingFood] = useState(false);
  const [editFoodState, setEditFoodState] = useState({
    foodName: '',
    description: '',
    price: 0,
    category: '',
    imageUrl: '',
    vegetarian: true,
    available: true,
  });
  const [isSavingFoodEdit, setIsSavingFoodEdit] = useState(false);

  const restForm = useForm<RestaurantFormValues>({
    resolver: zodResolver(restaurantSchema),
    defaultValues: {
      restaurantName: '',
      email: session?.email ?? '',
      phoneNumber: '',
      cuisineType: '',
      description: '',
    },
  });

  const foodForm = useForm<FoodItemFormValues>({
    resolver: zodResolver(foodItemSchema),
    defaultValues: {
      restaurantId: 0,
      foodName: '',
      description: '',
      price: 199,
      category: 'Main Course',
      imageUrl: '',
      vegetarian: true,
      available: true,
    },
  });

  const myRestaurants = useMemo(() => {
    if (!session?.userId) return [];
    return restaurants.filter((r) => r.ownerId === session.userId);
  }, [restaurants, session?.userId]);

  const maxCarouselIndex = Math.max(0, menuItems.length - MENU_CAROUSEL_SIZE);
  const safeCarouselIndex = Math.min(menuCarouselIndex, maxCarouselIndex);
  const visibleMenuItems = useMemo(
    () => menuItems.slice(safeCarouselIndex, safeCarouselIndex + MENU_CAROUSEL_SIZE),
    [menuItems, safeCarouselIndex]
  );

  const loadRestaurants = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await restaurantService.getAllRestaurants();
      setRestaurants(list);
      try {
        const res = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'}/api/users/delivery-partners`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token') ?? ''}` },
        });
        if (res.ok) {
          const partners = await res.json();
          if (Array.isArray(partners)) setDeliveryPartners(partners);
        }
      } catch {
        // fallback to manual input if endpoint unavailable
      }
      const owned = list.filter((r) => r.ownerId === session?.userId);
      const initial = owned[0] ?? null;
      if (initial) {
        setSelectedRestaurantId((prev) => prev ?? initial.id);
      }
    } catch (err) {
      setError(handleApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, [session?.userId]);

  const loadRestaurantDetails = useCallback(
    async (restId: number) => {
      try {
        const [foods, restOrders] = await Promise.all([
          foodService.getFoodByRestaurantId(restId),
          orderService.getRestaurantOrders(restId),
        ]);
        setMenuItems(foods);
        setMenuCarouselIndex(0);
        setOrders(
          [...restOrders].sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          )
        );

        const deliveryMap: Record<number, DeliveryResponse> = {};
        await Promise.all(
          restOrders.map(async (order) => {
            try {
              const del = await deliveryService.getDeliveryByOrderId(order.id);
              deliveryMap[order.id] = del;
            } catch {
              // Order has no delivery record yet
            }
          })
        );
        setDeliveriesByOrder(deliveryMap);
      } catch (err) {
        showToast(
          'Failed to load restaurant workspace',
          'error',
          handleApiError(err).message
        );
      }
    },
    [showToast]
  );

  useEffect(() => {
    void loadRestaurants();
  }, [loadRestaurants]);

  useEffect(() => {
    if (selectedRestaurantId !== null) {
      foodForm.setValue('restaurantId', selectedRestaurantId);
      void loadRestaurantDetails(selectedRestaurantId);
    }
  }, [selectedRestaurantId, loadRestaurantDetails, foodForm]);

  const refreshSelectedRestaurant = useCallback(() => {
    if (selectedRestaurantId !== null) {
      void loadRestaurantDetails(selectedRestaurantId);
    }
  }, [selectedRestaurantId, loadRestaurantDetails]);

  useRealtime('order-created', refreshSelectedRestaurant);
  useRealtime('order-status-updated', refreshSelectedRestaurant);
  useRealtime('delivery-updated', refreshSelectedRestaurant);
  useRealtime('payment-completed', refreshSelectedRestaurant);
  useRealtime('PAYMENT_COMPLETED', refreshSelectedRestaurant);

  // Background polling fallback so restaurant orders & dispatch stay synced
  useEffect(() => {
    if (selectedRestaurantId === null) return;
    const timer = window.setInterval(() => {
      void loadRestaurantDetails(selectedRestaurantId);
    }, 45000);
    return () => window.clearInterval(timer);
  }, [selectedRestaurantId, loadRestaurantDetails]);

  useEffect(() => {
    if (!location.hash) return;
    const targetId = location.hash.replace('#', '');
    const el = document.getElementById(targetId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location.hash, isLoading]);

  const handleRegisterRestaurant = async (values: RestaurantFormValues) => {
    if (!session?.userId) return;
    try {
      const created = await restaurantService.registerRestaurant({
        ...values,
        ownerId: session.userId,
      });
      setRestaurants((prev) => [...prev, created]);
      setSelectedRestaurantId(created.id);
      setIsRegRestaurantOpen(false);
      restForm.reset();
      showToast(`${created.restaurantName} registered!`, 'success');
    } catch (err) {
      showToast('Registration failed', 'error', handleApiError(err).message);
    }
  };

  const handleAddFood = async (values: FoodItemFormValues) => {
    try {
      const targetRestaurantId = selectedRestaurantId ?? values.restaurantId;
      const created = await foodService.addFoodItem({
        ...values,
        restaurantId: targetRestaurantId,
      });
      setMenuItems((prev) => [...prev, created]);
      setIsAddFoodOpen(false);
      foodForm.reset({
        restaurantId: selectedRestaurantId ?? 0,
        foodName: '',
        description: '',
        price: 199,
        category: 'Main Course',
        imageUrl: '',
        vegetarian: true,
        available: true,
      });
      showToast(`${created.foodName} added to menu`, 'success');
    } catch (err) {
      const targetRestaurantId = selectedRestaurantId ?? values.restaurantId;
      if (targetRestaurantId) {
        try {
          const latestMenu = await foodService.getFoodByRestaurantId(targetRestaurantId);
          if (latestMenu.some((item: FoodItemResponse) => item.foodName.toLowerCase() === values.foodName.trim().toLowerCase())) {
            setMenuItems(latestMenu);
            setIsAddFoodOpen(false);
            foodForm.reset({
              restaurantId: selectedRestaurantId ?? 0,
              foodName: '',
              description: '',
              price: 199,
              category: 'Main Course',
              imageUrl: '',
              vegetarian: true,
              available: true,
            });
            showToast(`${values.foodName} added to menu`, 'success');
            return;
          }
        } catch {
          // ignore fallback refresh error
        }
      }
      showToast('Could not add dish', 'error', handleApiError(err).message);
    }
  };

  const handleToggleAvailability = async (food: FoodItemResponse) => {
    try {
      const updated = await foodService.updateAvailability(food.id, !food.available);
      setMenuItems((prev) => prev.map((item) => (item.id === food.id ? updated : item)));
      showToast(
        `${updated.foodName} marked ${updated.available ? 'available' : 'unavailable'}`,
        'info'
      );
    } catch (err) {
      showToast('Update failed', 'error', handleApiError(err).message);
    }
  };

  const handleDeleteFood = async (foodId: number) => {
    try {
      await foodService.deleteFoodItem(foodId);
      setMenuItems((prev) => prev.filter((item) => item.id !== foodId));
      showToast('Dish deleted', 'info');
    } catch (err) {
      showToast('Delete failed', 'error', handleApiError(err).message);
    }
  };

  const handleUpdateOrderStatus = async (orderId: number, orderStatus: string) => {
    try {
      const updated = await orderService.updateOrderStatus(orderId, { orderStatus });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      showToast(`Order #${orderId} updated to ${orderStatus}`, 'success');
    } catch (err) {
      showToast('Status update failed', 'error', handleApiError(err).message);
    }
  };

  const handleCreateDelivery = async (order: OrderResponse) => {
    const partnerRaw = partnerIdInputs[order.id]?.trim();
    const partnerId = partnerRaw ? Number(partnerRaw) : null;
    if (partnerRaw && (!Number.isInteger(partnerId) || (partnerId ?? 0) <= 0)) {
      showToast('Enter a valid numeric Delivery Partner ID', 'error');
      return;
    }

    try {
      const created = await deliveryService.createDelivery({
        orderId: order.id,
        customerId: order.customerId,
        deliveryPartnerId: partnerId,
        pickupAddress: `Restaurant #${order.restaurantId}`,
        deliveryAddress: order.deliveryAddress,
      });
      setDeliveriesByOrder((prev) => ({ ...prev, [order.id]: created }));
      showToast(`Delivery #${created.id} created`, 'success');
    } catch (err) {
      showToast('Could not create delivery', 'error', handleApiError(err).message);
    }
  };

  const handleAssignPartner = async (orderId: number, deliveryId: number) => {
    const partnerId = Number(partnerIdInputs[orderId]?.trim());
    if (!Number.isInteger(partnerId) || partnerId <= 0) {
      showToast('Enter a valid numeric Delivery Partner ID', 'error');
      return;
    }
    try {
      const updated = await deliveryService.assignDeliveryPartner(deliveryId, partnerId);
      setDeliveriesByOrder((prev) => ({ ...prev, [orderId]: updated }));
      showToast(`Assigned Partner #${partnerId}`, 'success');
    } catch (err) {
      showToast('Assignment failed', 'error', handleApiError(err).message);
    }
  };

  const handlePrevMenu = () => {
    setMenuCarouselIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNextMenu = () => {
    setMenuCarouselIndex((prev) => Math.min(maxCarouselIndex, prev + 1));
  };

  if (isLoading) {
    return <Loader fullPage label="Loading restaurant dashboard..." />;
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <ErrorState message={error} onRetry={loadRestaurants} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            <Store className="h-7 w-7 text-brand-500" />
            Restaurant Portal
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your restaurant menu, incoming orders, and delivery dispatch.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {myRestaurants.length > 0 && (
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 shadow-sm">
              <label
                htmlFor="ye-restaurant-select"
                className="text-xs font-bold text-slate-600 whitespace-nowrap"
              >
                Ye Restaurant:
              </label>
              <select
                id="ye-restaurant-select"
                aria-label="Ye Restaurant"
                value={selectedRestaurantId ?? ''}
                onChange={(e) => setSelectedRestaurantId(Number(e.target.value))}
                className="bg-transparent text-sm font-bold text-slate-900 focus:outline-none"
              >
                {myRestaurants.map((rest) => (
                  <option key={rest.id} value={rest.id}>
                    {rest.restaurantName} (ID: #{rest.id})
                  </option>
                ))}
              </select>
            </div>
          )}

          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsRegRestaurantOpen(true)}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Register Restaurant
          </Button>
        </div>
      </div>

      {myRestaurants.length === 0 ? (
        <EmptyState
          icon={<Store className="h-7 w-7" />}
          title="No restaurants registered yet"
          description="Register your restaurant profile to start publishing dishes and receiving orders."
          action={
            <Button variant="primary" onClick={() => setIsRegRestaurantOpen(true)}>
              Register Your Restaurant
            </Button>
          }
        />
      ) : (
        <>
          {/* Restaurant Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            {myRestaurants.map((rest) => (
              <button
                key={rest.id}
                type="button"
                onClick={() => setSelectedRestaurantId(rest.id)}
                className={`rounded-2xl border px-4 py-2 text-sm font-bold transition-colors ${
                  selectedRestaurantId === rest.id
                    ? 'border-brand-500 bg-brand-50 text-brand-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                {rest.restaurantName} (#{rest.id})
              </button>
            ))}
          </div>

          {/* Menu Management Carousel */}
          <section
            id="menu"
            className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
                  <Utensils className="h-5 w-5 text-brand-500" />
                  Menu Items ({menuItems.length})
                </h2>
                {menuItems.length > 0 && (
                  <span className="text-xs font-medium text-slate-400 tabular-nums">
                    Showing {safeCarouselIndex + 1}–
                    {Math.min(safeCarouselIndex + MENU_CAROUSEL_SIZE, menuItems.length)} of{' '}
                    {menuItems.length}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {menuItems.length > MENU_CAROUSEL_SIZE && (
                  <div className="flex items-center gap-1.5 mr-1">
                    <button
                      type="button"
                      onClick={handlePrevMenu}
                      disabled={safeCarouselIndex === 0}
                      aria-label="Previous menu items"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNextMenu}
                      disabled={safeCarouselIndex >= maxCarouselIndex}
                      aria-label="Next menu items"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsAddFoodOpen(true)}
                  leftIcon={<Plus className="h-4 w-4" />}
                >
                  Add Dish
                </Button>
              </div>
            </div>

            {menuItems.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                No dishes published for this restaurant yet.
              </p>
            ) : (
              <div className="mt-4 relative flex items-center gap-3">
                {menuItems.length > MENU_CAROUSEL_SIZE && (
                  <button
                    type="button"
                    onClick={handlePrevMenu}
                    disabled={safeCarouselIndex === 0}
                    aria-label="Previous dish"
                    className="hidden sm:inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                )}

                <div className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-3">
                  {visibleMenuItems.map((food) => (
                    <div
                      key={food.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200 p-4"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-bold text-slate-900">{food.foodName}</h3>
                          <span className="font-extrabold text-brand-600 tabular-nums">
                            {formatCurrency(food.price)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {food.category} • {food.vegetarian ? 'Veg' : 'Non-Veg'}
                        </p>
                        <p className="mt-2 line-clamp-2 text-xs text-slate-600">
                          {food.description}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                        <button
                          type="button"
                          onClick={() => void handleToggleAvailability(food)}
                          className={`rounded-full px-3 py-1 text-xs font-bold ${
                            food.available
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {food.available ? 'Available' : 'Unavailable'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setViewingFood(food);
                            setIsEditingFood(false);
                            setEditFoodState({
                              foodName: food.foodName,
                              description: food.description ?? '',
                              price: food.price,
                              category: food.category ?? '',
                              imageUrl: food.imageUrl ?? '',
                              vegetarian: food.vegetarian,
                              available: food.available,
                            });
                          }}
                          className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteFood(food.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          aria-label={`Delete ${food.foodName}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {menuItems.length > MENU_CAROUSEL_SIZE && (
                  <button
                    type="button"
                    onClick={handleNextMenu}
                    disabled={safeCarouselIndex >= maxCarouselIndex}
                    aria-label="Next dish"
                    className="hidden sm:inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                )}
              </div>
            )}
          </section>

          {/* Orders & Dispatch */}
          <section
            id="orders"
            className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card"
          >
            <h2 className="flex items-center gap-2 border-b border-slate-100 pb-4 text-lg font-extrabold text-slate-900">
              <Truck className="h-5 w-5 text-brand-500" />
              Restaurant Orders &amp; Delivery Dispatch ({orders.length})
            </h2>

            {orders.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                No orders received for this restaurant yet.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {orders.map((order) => {
                  const delivery = deliveriesByOrder[order.id];
                  return (
                    <div
                      key={order.id}
                      className="rounded-2xl border border-slate-200 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-extrabold text-slate-900">
                            Order #{order.id}
                          </span>
                          <StatusBadge status={order.orderStatus} />
                          <StatusBadge status={order.paymentStatus} />
                          {delivery && (
                            <StatusBadge status={delivery.deliveryStatus} />
                          )}
                        </div>
                        <span className="font-extrabold text-slate-900 tabular-nums">
                          {formatCurrency(order.totalAmount)}
                        </span>
                      </div>

                      <p className="text-xs text-slate-500">
                        Customer #{order.customerId} • {formatDateTime(order.createdAt)} •{' '}
                        {order.deliveryAddress}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        {(() => {
                          const isHandedOver =
                            ['PICKED_UP', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(
                              order.orderStatus
                            ) ||
                            (delivery != null &&
                              ['PICKED_UP', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(
                                delivery.deliveryStatus
                              ));
                          const isAssigned = Boolean(delivery?.deliveryPartnerId);

                          return (
                            <>
                              <select
                                aria-label={`Update status for order ${order.id}`}
                                value={
                                  RESTAURANT_ORDER_STATUS_OPTIONS.includes(
                                    order.orderStatus as (typeof RESTAURANT_ORDER_STATUS_OPTIONS)[number]
                                  )
                                    ? order.orderStatus
                                    : ''
                                }
                                disabled={isHandedOver}
                                onChange={(e) => {
                                  if (e.target.value) {
                                    void handleUpdateOrderStatus(order.id, e.target.value);
                                  }
                                }}
                                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <option value="" disabled>
                                  {order.orderStatus}
                                </option>
                                {RESTAURANT_ORDER_STATUS_OPTIONS.map((statusOpt) => (
                                  <option key={statusOpt} value={statusOpt}>
                                    {statusOpt === 'CANCELLED'
                                      ? 'Cancel'
                                      : statusOpt.charAt(0) + statusOpt.slice(1).toLowerCase()}
                                  </option>
                                ))}
                              </select>

                              {!isHandedOver && !delivery && (
                                <div className="flex flex-wrap items-center gap-2">
                                  {deliveryPartners.length > 0 ? (
                                    <select
                                      value={partnerIdInputs[order.id] ?? ''}
                                      onChange={(e) =>
                                        setPartnerIdInputs((prev) => ({
                                          ...prev,
                                          [order.id]: e.target.value,
                                        }))
                                      }
                                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800"
                                    >
                                      <option value="">Select Delivery Partner (optional)</option>
                                      {deliveryPartners.map((p) => (
                                        <option key={p.id} value={String(p.id)}>
                                          {p.name} (#{p.id})
                                        </option>
                                      ))}
                                    </select>
                                  ) : (
                                    <input
                                      type="number"
                                      placeholder="Partner ID (optional)"
                                      value={partnerIdInputs[order.id] ?? ''}
                                      onChange={(e) =>
                                        setPartnerIdInputs((prev) => ({
                                          ...prev,
                                          [order.id]: e.target.value,
                                        }))
                                      }
                                      className="w-40 rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
                                    />
                                  )}
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => void handleCreateDelivery(order)}
                                  >
                                    Create Delivery
                                  </Button>
                                </div>
                              )}

                              {!isHandedOver && delivery && !isAssigned && (
                                <div className="flex flex-wrap items-center gap-2">
                                  {deliveryPartners.length > 0 ? (
                                    <select
                                      value={partnerIdInputs[order.id] ?? ''}
                                      onChange={(e) =>
                                        setPartnerIdInputs((prev) => ({
                                          ...prev,
                                          [order.id]: e.target.value,
                                        }))
                                      }
                                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800"
                                    >
                                      <option value="">Select Delivery Partner</option>
                                      {deliveryPartners.map((p) => (
                                        <option key={p.id} value={String(p.id)}>
                                          {p.name} (#{p.id})
                                        </option>
                                      ))}
                                    </select>
                                  ) : (
                                    <input
                                      type="number"
                                      placeholder="Partner ID"
                                      value={partnerIdInputs[order.id] ?? ''}
                                      onChange={(e) =>
                                        setPartnerIdInputs((prev) => ({
                                          ...prev,
                                          [order.id]: e.target.value,
                                        }))
                                      }
                                      className="w-32 rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
                                    />
                                  )}
                                  <Button
                                    variant="primary"
                                    size="sm"
                                    onClick={() =>
                                      void handleAssignPartner(order.id, delivery.id)
                                    }
                                  >
                                    Assign Partner
                                  </Button>
                                </div>
                              )}

                              {isAssigned && !isHandedOver && (
                                <span className="text-xs font-semibold text-teal-700 bg-teal-50 px-3 py-1.5 rounded-xl">
                                  Assigned to Partner #{delivery?.deliveryPartnerId}
                                </span>
                              )}

                              <Button
                                variant={isHandedOver ? 'outline' : 'primary'}
                                size="sm"
                                disabled={!isAssigned || isHandedOver}
                                onClick={() =>
                                  void handleUpdateOrderStatus(order.id, 'PICKED_UP')
                                }
                              >
                                {isHandedOver ? 'Handed Over (Locked)' : 'Hand Over'}
                              </Button>
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <RestaurantAnalyticsSection
            orders={orders}
            restaurantName={
              myRestaurants.find((r) => r.id === selectedRestaurantId)?.restaurantName
            }
          />
        </>
      )}

      {/* Register Restaurant Modal */}
      <Modal
        isOpen={isRegRestaurantOpen}
        onClose={() => setIsRegRestaurantOpen(false)}
        title="Register New Restaurant"
      >
        <form
          onSubmit={restForm.handleSubmit(handleRegisterRestaurant)}
          className="space-y-3.5"
        >
          <Input
            label="Restaurant Name"
            error={restForm.formState.errors.restaurantName?.message}
            {...restForm.register('restaurantName')}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Email"
              type="email"
              error={restForm.formState.errors.email?.message}
              {...restForm.register('email')}
            />
            <Input
              label="Phone Number"
              error={restForm.formState.errors.phoneNumber?.message}
              {...restForm.register('phoneNumber')}
            />
          </div>
          <Input
            label="Cuisine Type"
            placeholder="North Indian, Italian..."
            error={restForm.formState.errors.cuisineType?.message}
            {...restForm.register('cuisineType')}
          />
          <Input
            label="Description"
            error={restForm.formState.errors.description?.message}
            {...restForm.register('description')}
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsRegRestaurantOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={restForm.formState.isSubmitting}
            >
              Register Restaurant
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Food Item Modal */}
      <Modal
        isOpen={isAddFoodOpen}
        onClose={() => setIsAddFoodOpen(false)}
        title="Add Menu Dish"
      >
        <form
          onSubmit={foodForm.handleSubmit(handleAddFood)}
          className="space-y-3.5"
        >
          <Input
            label="Dish Name"
            error={foodForm.formState.errors.foodName?.message}
            {...foodForm.register('foodName')}
          />
          <Input
            label="Description"
            error={foodForm.formState.errors.description?.message}
            {...foodForm.register('description')}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Price (INR)"
              type="number"
              step="0.01"
              error={foodForm.formState.errors.price?.message}
              {...foodForm.register('price', { valueAsNumber: true })}
            />
            <Input
              label="Category"
              placeholder="Pizza, Biryani, Desserts..."
              error={foodForm.formState.errors.category?.message}
              {...foodForm.register('category')}
            />
          </div>
          <Input
            label="Image URL (optional)"
            placeholder="https://..."
            error={foodForm.formState.errors.imageUrl?.message}
            {...foodForm.register('imageUrl')}
          />
          <div className="flex items-center gap-6 text-sm text-slate-700">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300 text-brand-500"
                {...foodForm.register('vegetarian')}
              />
              Vegetarian
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300 text-brand-500"
                {...foodForm.register('available')}
              />
              Available now
            </label>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsAddFoodOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={foodForm.formState.isSubmitting}
            >
              Publish Dish
            </Button>
          </div>
        </form>
      </Modal>
      {/* View / Edit Food Modal */}
      <Modal
        isOpen={Boolean(viewingFood)}
        onClose={() => {
          setViewingFood(null);
          setIsEditingFood(false);
        }}
        title={isEditingFood ? 'Edit Dish' : viewingFood?.foodName ?? 'Dish Details'}
      >
        {viewingFood && !isEditingFood ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-500">
                {viewingFood.category} • {viewingFood.vegetarian ? 'Veg' : 'Non-Veg'}
              </span>
              <span className="text-lg font-extrabold text-brand-600">
                {formatCurrency(viewingFood.price)}
              </span>
            </div>
            <p className="text-sm text-slate-700">
              {viewingFood.description || 'No description provided.'}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setViewingFood(null)}>
                Close
              </Button>
              <Button variant="primary" onClick={() => setIsEditingFood(true)}>
                Edit Dish
              </Button>
            </div>
          </div>
        ) : viewingFood ? (
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              setIsSavingFoodEdit(true);
              try {
                const updated = await foodService.updateFoodItem(viewingFood.id, {
                  ...editFoodState,
                  restaurantId: viewingFood.restaurantId,
                });
                setMenuItems((prev) =>
                  prev.map((item) => (item.id === updated.id ? updated : item))
                );
                setViewingFood(updated);
                setIsEditingFood(false);
                showToast('Dish updated successfully', 'success');
              } catch (err) {
                showToast('Failed to update dish', 'error', handleApiError(err).message);
              } finally {
                setIsSavingFoodEdit(false);
              }
            }}
          >
            <Input
              label="Dish Name"
              value={editFoodState.foodName}
              onChange={(e) =>
                setEditFoodState((s) => ({ ...s, foodName: e.target.value }))
              }
              required
            />
            <Input
              label="Category"
              value={editFoodState.category}
              onChange={(e) =>
                setEditFoodState((s) => ({ ...s, category: e.target.value }))
              }
              required
            />
            <Input
              label="Price (₹)"
              type="number"
              value={String(editFoodState.price)}
              onChange={(e) =>
                setEditFoodState((s) => ({ ...s, price: Number(e.target.value) }))
              }
              required
            />
            <Input
              label="Description"
              value={editFoodState.description}
              onChange={(e) =>
                setEditFoodState((s) => ({ ...s, description: e.target.value }))
              }
            />
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={editFoodState.vegetarian}
                onChange={(e) =>
                  setEditFoodState((s) => ({ ...s, vegetarian: e.target.checked }))
                }
              />
              Vegetarian
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEditingFood(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" isLoading={isSavingFoodEdit}>
                Save Changes
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
