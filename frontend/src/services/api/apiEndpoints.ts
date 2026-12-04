export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/api/auth/login',
  },
  USERS: {
    REGISTER_CUSTOMER: '/api/users/register',
    REGISTER_RESTAURANT: '/api/users/register/restaurant',
    REGISTER_DELIVERY_PARTNER: '/api/users/register/delivery-partner',
    BASE: '/api/users',
    BY_ID: (id: number) => `/api/users/${id}`,
    ADDRESSES: (userId: number) => `/api/users/${userId}/addresses`,
    ADDRESS_BY_ID: (userId: number, addressId: number) =>
      `/api/users/${userId}/addresses/${addressId}`,
  },
  RESTAURANTS: {
    BASE: '/api/restaurants',
    REGISTER: '/api/restaurants/register',
    BY_ID: (id: number) => `/api/restaurants/${id}`,
    ADDRESS: (restaurantId: number) => `/api/restaurants/${restaurantId}/address`,
    HOURS: (restaurantId: number) => `/api/restaurants/${restaurantId}/hours`,
    HOUR_BY_ID: (restaurantId: number, hoursId: number) =>
      `/api/restaurants/${restaurantId}/hours/${hoursId}`,
  },
  FOODS: {
    BASE: '/api/foods',
    BY_ID: (id: number) => `/api/foods/${id}`,
    BY_RESTAURANT: (restaurantId: number) => `/api/foods/restaurant/${restaurantId}`,
    AVAILABILITY: (id: number) => `/api/foods/${id}/availability`,
  },
  SWIPES: {
    BASE: '/api/swipes',
    BY_ID: (id: number) => `/api/swipes/${id}`,
    BY_CUSTOMER: (customerId: number) => `/api/swipes/customer/${customerId}`,
    SELECTED: (customerId: number) => `/api/swipes/customer/${customerId}/selected`,
    SKIPPED: (customerId: number) => `/api/swipes/customer/${customerId}/skipped`,
  },
  ORDERS: {
    BASE: '/api/orders',
    BY_ID: (id: number) => `/api/orders/${id}`,
    BY_CUSTOMER: (customerId: number) => `/api/orders/customer/${customerId}`,
    BY_RESTAURANT: (restaurantId: number) => `/api/orders/restaurant/${restaurantId}`,
    UPDATE_STATUS: (id: number) => `/api/orders/${id}/status`,
    CANCEL: (id: number) => `/api/orders/${id}/cancel`,
  },
  PAYMENTS: {
    BASE: '/api/payments',
    BY_ID: (id: number) => `/api/payments/${id}`,
    BY_ORDER: (orderId: number) => `/api/payments/order/${orderId}`,
    BY_CUSTOMER: (customerId: number) => `/api/payments/customer/${customerId}`,
    UPDATE_STATUS: (id: number) => `/api/payments/${id}/status`,
  },
  DELIVERIES: {
    BASE: '/api/deliveries',
    BY_ID: (id: number) => `/api/deliveries/${id}`,
    BY_ORDER: (orderId: number) => `/api/deliveries/order/${orderId}`,
    BY_CUSTOMER: (customerId: number) => `/api/deliveries/customer/${customerId}`,
    BY_PARTNER: (partnerId: number) => `/api/deliveries/partner/${partnerId}`,
    ASSIGN: (id: number, partnerId: number) => `/api/deliveries/${id}/assign/${partnerId}`,
    UPDATE_STATUS: (id: number) => `/api/deliveries/${id}/status`,
  },
  DELIVERY_LOCATIONS: {
    BASE: '/api/delivery-locations',
    HISTORY: (deliveryId: number) => `/api/delivery-locations/${deliveryId}/history`,
    LATEST: (deliveryId: number) => `/api/delivery-locations/${deliveryId}/latest`,
  },
  NOTIFICATIONS: {
    BY_USER: (userId: number) => `/api/notifications/user/${userId}`,
    UNREAD: (userId: number) => `/api/notifications/user/${userId}/unread`,
    MARK_READ: (id: number) => `/api/notifications/${id}/read`,
    BY_ID: (id: number) => `/api/notifications/${id}`,
  },
} as const;
