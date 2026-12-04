# SwipeBite Backend Integration Notes & Limitations

These observations are derived strictly from inspecting the Java Spring Boot microservices source code. No backend files were modified.

## 1. CORS Configuration on `api-gateway`
- `api-gateway/src/main/java/com/swipebite/gateway/config/SecurityConfig.java` does not define a `CorsConfigurationSource` or global CORS filter.
- Direct browser requests from `http://localhost:5173` to `http://localhost:8080` will fail preflight (`OPTIONS`) unless CORS is enabled on the gateway or requests are proxied.
- For local Vite development, `vite.config.ts` includes a `/api` proxy targeting `http://localhost:8080`. If you leave `VITE_API_BASE_URL` unset or empty in `.env.local`, Vite proxies `/api/*` seamlessly; if CORS is configured on the gateway, set `VITE_API_BASE_URL=http://localhost:8080`.

## 2. Public Catalog Browsing Requires Authentication
- In `api-gateway` `SecurityConfig`, `/api/foods/**` and `/api/restaurants/**` are not in `.permitAll()` (`/api/foods/**` falls under `.anyRequest().authenticated()`, and `GET /api/restaurants/**` requires `CUSTOMER` or `RESTAURANT`).
- Therefore, unauthenticated visitors on the Home page cannot load live menu items or restaurant lists. The frontend keeps the Home page functional without failing on 401 and directs users to log in / register before entering `/discover`.

## 3. `/api/users/**` Gateway Role Restriction
- `api-gateway` restricts `/api/users/**` (other than `/register*`) to `hasRole("CUSTOMER")`.
- Consequently:
  1. `RESTAURANT` and `DELIVERY_PARTNER` users receive `403 Forbidden` if calling `GET /api/users/{id}` or `/api/users/{userId}/addresses`. The frontend derives their basic profile identity (`userId`, `email`, `role`) from the login response / JWT payload and skips `GET /api/users/{id}` for non-customer roles.
  2. Restaurant owners cannot query a list of registered delivery partners via `/api/users` to pick a partner when calling `PUT /api/deliveries/{id}/assign/{partnerId}`; the Restaurant Dashboard therefore accepts a numeric Delivery Partner ID input.

## 4. `Address` JSON Field Naming (`isDefault` vs `default`)
- In `AddressRequest.java` and `AddressResponse.java`, the boolean field is named `private boolean isDefault;` with Lombok-less getter `isDefault()` and setter `setDefault(boolean)`.
- Standard Jackson serializes `isDefault()` as `"default"` (stripping the `is` prefix for boolean getters). To ensure compatibility, the frontend treats `"default"` as the primary property and safely reads `address.default ?? address.isDefault` when parsing responses.

## 5. Swipe Behavior & Duplicate Handling
- `SwipeService.createSwipe`:
  - `"LEFT"` swipes are **not saved** in MySQL; `GET /api/swipes/customer/{customerId}/skipped` will normally return `[]`.
  - `"RIGHT"` swipes are persisted; swiping `"RIGHT"` twice on the same `(customerId, foodId)` throws `IllegalArgumentException`, which `swipe-service`'s `GlobalExceptionHandler` converts into HTTP `500`. The frontend pre-fetches `GET /api/swipes/customer/{customerId}/selected` and removes already-liked foods from the active swipe deck (while locking buttons during in-flight requests).

## 6. Single-Restaurant Order Constraint & Cart Flow
- `OrderService.createOrder` enforces `"All food items must belong to the same restaurant"` and validates availability via `food-catalog-service`.
- The frontend Cart enforces a single-restaurant cart and warns the user with a confirmation dialog before switching restaurants.

## 7. Payment Workflow Nuances
- `payment-service` does not integrate an external payment gateway (no card tokenization, Stripe/Razorpay SDK, or strict `paymentMethod` enum).
- Payment creation (`POST /api/payments`) creates a `PENDING` payment record (max one per `orderId`; `existsByOrderId` rejects a second `POST` for the same order).
- Payment completion or failure happens via `PUT /api/payments/{id}/status?status=SUCCESS|FAILED`. Note that `PaymentService.updatePaymentStatus` allows updating status on an existing payment record (so retrying a `FAILED` payment reuses the existing payment ID via `PUT /api/payments/{id}/status?status=SUCCESS` rather than calling `POST /api/payments` again).

## 8. Delivery Lifecycle & Location Tracking
- `DeliveryService.createDelivery` is **not** automatically triggered by Kafka when an order or payment succeeds; a `RESTAURANT` user must create the delivery (`POST /api/deliveries`) and assign a partner (`PUT /api/deliveries/{id}/assign/{partnerId}`).
- Delivery status progression: `PENDING` -> `ASSIGNED` -> `PICKED_UP` -> `OUT_FOR_DELIVERY` -> `DELIVERED` (or `FAILED`).
- Real-time WebSocket/SSE push is not implemented; `TrackOrderPage` uses honest REST status polling and optionally displays recorded GPS coordinates from `GET /api/delivery-locations/{deliveryId}/latest` only if the backend returns them (treating 404 `"Location not available"` cleanly without inventing coordinates).

## 9. `food-catalog-service` and `order-service` Authorization Gaps
- Gateway allows any authenticated role on `/api/foods/**` and `GET /api/orders/**`, and `food-catalog-service` / `order-service` have `permitAll()` internally. The frontend enforces role-appropriate UI separation via `ProtectedRoute`, while noting that backend role guards on food mutations should be tightened in future backend iterations.
