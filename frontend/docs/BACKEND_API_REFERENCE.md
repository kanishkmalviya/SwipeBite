# SwipeBite Backend API Reference

Verified directly against the Spring Boot microservices source code under `backend/`.

- **API Gateway Base URL (Development):** `http://localhost:8080`
- **Service Discovery:** `eureka-server` (`8761`)
- **Authentication:** `Authorization: Bearer <jwt_token>`
  - Gateway `JwtAuthenticationFilter` validates JWT claims (`sub` = email, `role`, `userId`) and forwards `X-Authenticated-User-Id` downstream.

---

## 1. Gateway Routing Table

| Path Prefix | Target Service | Port |
|---|---|---|
| `/api/auth/**` | `user-service` | 8081 |
| `/api/users/**` | `user-service` | 8081 |
| `/api/restaurants/**` | `restaurant-service` | 8082 |
| `/api/foods/**` | `food-catalog-service` | 8083 |
| `/api/swipes/**` | `swipe-service` | 8084 |
| `/api/orders/**` | `order-service` | 8085 |
| `/api/payments/**` | `payment-service` | 8086 |
| `/api/deliveries/**` | `delivery-service` | 8087 |
| `/api/delivery-locations/**` | `delivery-service` | 8087 |
| `/api/notifications/**` | `notification-service` | 8088 |

---

## 2. Authentication & User Service (`user-service`)

### Auth Endpoints
- `POST /api/auth/login` — **Public**
  - Request: `{ email: string, password: string }`
  - Response `200`: `{ token: string, tokenType: "Bearer", userId: number, email: string, role: "CUSTOMER" | "RESTAURANT" | "DELIVERY_PARTNER" }`

### Registration Endpoints (Public)
- `POST /api/users/register` — Registers a `CUSTOMER`
- `POST /api/users/register/restaurant` — Registers a `RESTAURANT` user
- `POST /api/users/register/delivery-partner` — Registers a `DELIVERY_PARTNER` user
  - Request: `{ name: string, email: string, password: string, mobileNumber: string }`
  - Response `201`: `{ id, name, email, mobileNumber, role, createdAt, updatedAt }`

### User Profile Endpoints (`ROLE_CUSTOMER` at Gateway)
- `GET /api/users` — List all users
- `GET /api/users/{id}` — Get user profile by ID
- `PUT /api/users/{id}` — Update user (`name`, `email`, `mobileNumber`)
- `DELETE /api/users/{id}` — Delete user permanently

### Address Endpoints (`ROLE_CUSTOMER` at Gateway)
- `POST /api/users/{userId}/addresses`
  - Request: `{ houseNumber, street, area, city, state, pincode, addressType, default: boolean }`
  - Response `201`: `{ id, houseNumber, street, area, city, state, pincode, addressType, default: boolean }`
- `GET /api/users/{userId}/addresses` — List user addresses
- `PUT /api/users/{userId}/addresses/{addressId}` — Update address
- `DELETE /api/users/{userId}/addresses/{addressId}` — Delete address (`200` string)

---

## 3. Restaurant Service (`restaurant-service`)

### Restaurants
- `GET /api/restaurants` — **Roles:** `CUSTOMER`, `RESTAURANT`
- `GET /api/restaurants/{id}` — **Roles:** `CUSTOMER`, `RESTAURANT`
- `POST /api/restaurants/register` — **Role:** `RESTAURANT`
  - Request: `{ restaurantName, ownerId, email, phoneNumber, cuisineType, description }`
  - Response `200`: `{ id, restaurantName, ownerId, email, phoneNumber, cuisineType, description, status, createdAt, updatedAt }` (`status` defaults to `"PENDING"`)
- `PUT /api/restaurants/{id}` — **Role:** `RESTAURANT`
- `DELETE /api/restaurants/{id}` — **Role:** `RESTAURANT`

### Restaurant Address (`/api/restaurants/{restaurantId}/address`)
- `GET` (`CUSTOMER`, `RESTAURANT`), `POST` (`RESTAURANT`), `PUT` (`RESTAURANT`), `DELETE` (`RESTAURANT`)
  - Request: `{ houseNumber, street, area, city, state, pincode }`
  - Response: `{ id, restaurantId, houseNumber, street, area, city, state, pincode }`

### Restaurant Hours (`/api/restaurants/{restaurantId}/hours`)
- `GET` (`CUSTOMER`, `RESTAURANT`), `POST` (`RESTAURANT`), `PUT /{hoursId}` (`RESTAURANT`), `DELETE /{hoursId}` (`RESTAURANT`)
  - Request: `{ dayOfWeek: "MONDAY".."SUNDAY", openingTime: "HH:mm:ss", closingTime: "HH:mm:ss", closed: boolean }`
  - Response: `{ id, restaurantId, dayOfWeek, openingTime, closingTime, closed }`

---

## 4. Food Catalog Service (`food-catalog-service`)

All `/api/foods/**` routes require **Authenticated** user at Gateway.

- `GET /api/foods` — List all food items
- `GET /api/foods/{id}` — Get food item details
- `GET /api/foods/restaurant/{restaurantId}` — List food items for a restaurant
- `POST /api/foods` — Create food item
  - Request: `{ restaurantId, foodName, description, price, category, imageUrl, vegetarian, available }`
  - Response: `{ id, restaurantId, foodName, description, price, category, imageUrl, vegetarian, available, createdAt, updatedAt }`
- `PUT /api/foods/{id}` — Update food item
- `DELETE /api/foods/{id}` — Delete food item
- `PATCH /api/foods/{id}/availability?available=true|false` — Toggle availability

---

## 5. Swipe Service (`swipe-service`)

All `/api/swipes/**` routes require **`ROLE_CUSTOMER`** at Gateway.

- `POST /api/swipes`
  - Request: `{ customerId: number, foodId: number, restaurantId: number, swipeDirection: "RIGHT" | "LEFT" }`
  - Behavior:
    - `"LEFT"` is **not persisted** in DB and returns `SwipeResponse` with `id: null`.
    - `"RIGHT"` is persisted in DB; duplicate `(customerId, foodId)` throws `IllegalArgumentException`. Publishes `swipe-created` Kafka event.
  - Response `200`: `{ id, customerId, foodId, restaurantId, swipeDirection, createdAt }`
- `GET /api/swipes/{id}`
- `GET /api/swipes/customer/{customerId}`
- `GET /api/swipes/customer/{customerId}/selected` — All `"RIGHT"` swipes for customer
- `GET /api/swipes/customer/{customerId}/skipped` — Returns `"LEFT"` records (empty since `LEFT` is not saved)
- `DELETE /api/swipes/{id}` — Remove a saved swipe

---

## 6. Order Service (`order-service`)

Gateway rules: `PUT /api/orders/*/status` requires **`ROLE_RESTAURANT`**; all other `/api/orders/**` routes require **Authenticated**.

- `POST /api/orders`
  - Request: `{ customerId: number, restaurantId: number, deliveryAddress: string, items: [{ foodId: number, quantity: number }] }`
  - Server rules: All items must be available and belong to the same `restaurantId`. Backend calculates `price`, `subtotal`, `totalAmount`, sets `orderStatus = "PLACED"`, `paymentStatus = "PENDING"`, and publishes `order-created` Kafka event.
  - Response `200`: `{ id, customerId, restaurantId, totalAmount, orderStatus, paymentStatus, deliveryAddress, createdAt, items: [{ id, foodId, foodName, price, quantity, subtotal }] }`
- `GET /api/orders/{id}`
- `GET /api/orders/customer/{customerId}`
- `GET /api/orders/restaurant/{restaurantId}`
- `PUT /api/orders/{id}/status` (`ROLE_RESTAURANT`) — Request: `{ orderStatus: string }`
- `PUT /api/orders/{id}/cancel` — Sets `orderStatus = "CANCELLED"` unless `"DELIVERED"`

---

## 7. Payment Service (`payment-service`)

All `/api/payments/**` routes require **`ROLE_CUSTOMER`** at Gateway.

- `POST /api/payments`
  - Request: `{ orderId: number, customerId: number, amount: number, paymentMethod: string }`
  - Rules: Rejects duplicate payment for same `orderId`. Initial status is `"PENDING"`. Publishes `payment-updated` Kafka event.
  - Response `200`: `{ id, orderId, customerId, amount, paymentMethod, paymentStatus, transactionId, createdAt, updatedAt }`
- `GET /api/payments/{id}`
- `GET /api/payments/order/{orderId}`
- `GET /api/payments/customer/{customerId}`
- `PUT /api/payments/{id}/status?status=SUCCESS|FAILED`
  - Rules: `status` must be `"SUCCESS"` or `"FAILED"`. On `"SUCCESS"`, generates UUID `transactionId`. Publishes `payment-updated` Kafka event (which `order-service` consumes to update `Order.paymentStatus`).

---

## 8. Delivery Service (`delivery-service`)

### Deliveries (`/api/deliveries/**`)
- `POST /api/deliveries` (**`ROLE_RESTAURANT`**)
  - Request: `{ orderId, customerId, deliveryPartnerId?, pickupAddress, deliveryAddress }`
  - Initial `deliveryStatus`: `"PENDING"` (or `"ASSIGNED"` if `deliveryPartnerId` is provided).
- `PUT /api/deliveries/{id}/assign/{partnerId}` (**`ROLE_RESTAURANT`**) — Sets `deliveryPartnerId`, `deliveryStatus = "ASSIGNED"`, `assignedAt`.
- `PUT /api/deliveries/{id}/status?status=PICKED_UP|OUT_FOR_DELIVERY|DELIVERED|FAILED` (**`ROLE_DELIVERY_PARTNER`**)
  - Valid values enforced by backend: `"PICKED_UP"`, `"OUT_FOR_DELIVERY"`, `"DELIVERED"`, `"FAILED"`. Sets `deliveredAt` when `"DELIVERED"`.
- `GET /api/deliveries/customer/{customerId}` (**`ROLE_CUSTOMER`**)
- `GET /api/deliveries/partner/{partnerId}` (**`ROLE_DELIVERY_PARTNER`**)
- `GET /api/deliveries/order/{orderId}` (**`CUSTOMER`, `RESTAURANT`, `DELIVERY_PARTNER`**)
- `GET /api/deliveries/{id}` (**`CUSTOMER`, `RESTAURANT`, `DELIVERY_PARTNER`**)

### Delivery Locations (`/api/delivery-locations/**`) — Authenticated
- `POST /api/delivery-locations` — `{ deliveryId, deliveryPartnerId, latitude, longitude }`
- `GET /api/delivery-locations/{deliveryId}/history` — List of `{ id, deliveryId, deliveryPartnerId, latitude, longitude, recordedAt }`
- `GET /api/delivery-locations/{deliveryId}/latest` — Latest recorded coordinate (`404` if none recorded)

---

## 9. Notification Service (`notification-service`)

All `/api/notifications/**` routes require **Authenticated** user; controller verifies JWT `userId` matches path `{userId}`.

- `GET /api/notifications/user/{userId}`
- `GET /api/notifications/user/{userId}/unread`
- `PUT /api/notifications/{id}/read`
- `DELETE /api/notifications/{id}`
  - Response fields: `{ id, userId, title, message, notificationType, referenceId, read / isRead, createdAt }`
