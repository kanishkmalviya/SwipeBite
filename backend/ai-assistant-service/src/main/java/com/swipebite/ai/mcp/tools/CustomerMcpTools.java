package com.swipebite.ai.mcp.tools;

import java.util.List;
import java.util.Map;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.swipebite.ai.client.SwipeBiteApiClient;
import com.swipebite.ai.mcp.McpTool;
import com.swipebite.ai.mcp.McpToolContext;
import com.swipebite.ai.mcp.McpToolDefinition;

@Configuration
public class CustomerMcpTools {

    private final SwipeBiteApiClient api;

    public CustomerMcpTools(SwipeBiteApiClient api) {
        this.api = api;
    }

    private Long requireCustomerId(McpToolContext ctx) {
        if (ctx.userId() == null) {
            throw new SecurityException("Authenticated user ID is required");
        }
        return ctx.userId();
    }

    private Long parseOrderId(Map<String, Object> args) {
        Object raw = args.get("orderId");
        if (raw == null) {
            throw new IllegalArgumentException("orderId is required");
        }
        return Long.valueOf(String.valueOf(raw));
    }

    @Bean
    public McpTool getMyOrdersTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "get_my_orders",
                        "Fetch all orders placed by the authenticated customer.",
                        Map.of("type", "object", "properties", Map.of()),
                        "CUSTOMER"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                Long customerId = requireCustomerId(ctx);
                return api.getList("/api/orders/customer/" + customerId, ctx);
            }
        };
    }

    @Bean
    public McpTool trackOrderTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "track_order",
                        "Track an order's current status and delivery progress for the authenticated customer.",
                        Map.of(
                                "type", "object",
                                "properties", Map.of("orderId", Map.of("type", "integer", "description", "Order ID to track")),
                                "required", List.of("orderId")
                        ),
                        "CUSTOMER"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                Long customerId = requireCustomerId(ctx);
                Long orderId = parseOrderId(args);
                Map<String, Object> order = api.getMap("/api/orders/" + orderId, ctx);
                if (!String.valueOf(customerId).equals(String.valueOf(order.get("customerId")))) {
                    throw new SecurityException("You are not authorized to view this order");
                }
                Map<String, Object> delivery = Map.of();
                try {
                    delivery = api.getMap("/api/deliveries/order/" + orderId, ctx);
                } catch (Exception ignored) {
                }
                return Map.of("order", order, "delivery", delivery);
            }
        };
    }

    @Bean
    public McpTool getOrderDetailsTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "get_order_details",
                        "Get detailed information about a specific order belonging to the authenticated customer.",
                        Map.of(
                                "type", "object",
                                "properties", Map.of("orderId", Map.of("type", "integer")),
                                "required", List.of("orderId")
                        ),
                        "CUSTOMER"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                Long customerId = requireCustomerId(ctx);
                Long orderId = parseOrderId(args);
                Map<String, Object> order = api.getMap("/api/orders/" + orderId, ctx);
                if (!String.valueOf(customerId).equals(String.valueOf(order.get("customerId")))) {
                    throw new SecurityException("You are not authorized to view this order");
                }
                return order;
            }
        };
    }

    @Bean
    public McpTool getDeliveryDetailsTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "get_delivery_details",
                        "Get delivery partner and status details for a customer's order.",
                        Map.of(
                                "type", "object",
                                "properties", Map.of("orderId", Map.of("type", "integer")),
                                "required", List.of("orderId")
                        ),
                        "CUSTOMER"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                Long customerId = requireCustomerId(ctx);
                Long orderId = parseOrderId(args);
                Map<String, Object> order = api.getMap("/api/orders/" + orderId, ctx);
                if (!String.valueOf(customerId).equals(String.valueOf(order.get("customerId")))) {
                    throw new SecurityException("You are not authorized to view this delivery");
                }
                return api.getMap("/api/deliveries/order/" + orderId, ctx);
            }
        };
    }

    @Bean
    public McpTool getPaymentStatusTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "get_payment_status",
                        "Get payment status for a specific order of the authenticated customer.",
                        Map.of(
                                "type", "object",
                                "properties", Map.of("orderId", Map.of("type", "integer")),
                                "required", List.of("orderId")
                        ),
                        "CUSTOMER"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                Long customerId = requireCustomerId(ctx);
                Long orderId = parseOrderId(args);
                Map<String, Object> payment = api.getMap("/api/payments/order/" + orderId, ctx);
                if (!String.valueOf(customerId).equals(String.valueOf(payment.get("customerId")))) {
                    throw new SecurityException("You are not authorized to view this payment");
                }
                return payment;
            }
        };
    }

    @Bean
    public McpTool getPaymentHistoryTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "get_payment_history",
                        "Get all payment records for the authenticated customer.",
                        Map.of("type", "object", "properties", Map.of()),
                        "CUSTOMER"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                Long customerId = requireCustomerId(ctx);
                return api.getList("/api/payments/customer/" + customerId, ctx);
            }
        };
    }

    @Bean
    public McpTool searchFoodTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "search_food",
                        "Search available food items by keyword, vegetarian filter, or max price.",
                        Map.of(
                                "type", "object",
                                "properties", Map.of(
                                        "query", Map.of("type", "string", "description", "Food name or category keyword"),
                                        "maxPrice", Map.of("type", "number", "description", "Maximum price in INR"),
                                        "vegOnly", Map.of("type", "boolean", "description", "Filter vegetarian items only")
                                )
                        ),
                        "CUSTOMER"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                String query = args.get("query") != null ? String.valueOf(args.get("query")).toLowerCase() : "";
                Double maxPrice = args.get("maxPrice") != null ? Double.valueOf(String.valueOf(args.get("maxPrice"))) : null;
                Boolean vegOnly = args.get("vegOnly") != null ? Boolean.valueOf(String.valueOf(args.get("vegOnly"))) : null;

                List<Map<String, Object>> foods = api.getList("/api/foods", ctx);
                return foods.stream()
                        .filter(f -> query.isEmpty()
                                || String.valueOf(f.getOrDefault("foodName", "")).toLowerCase().contains(query)
                                || String.valueOf(f.getOrDefault("category", "")).toLowerCase().contains(query))
                        .filter(f -> maxPrice == null || Double.parseDouble(String.valueOf(f.getOrDefault("price", "0"))) <= maxPrice)
                        .filter(f -> vegOnly == null || !vegOnly || Boolean.TRUE.equals(f.get("vegetarian")) || Boolean.TRUE.equals(f.get("isVegetarian")))
                        .limit(12)
                        .toList();
            }
        };
    }

    @Bean
    public McpTool getRestaurantsTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "get_restaurants",
                        "List available restaurants on SwipeBite.",
                        Map.of(
                                "type", "object",
                                "properties", Map.of("query", Map.of("type", "string", "description", "Optional restaurant name or cuisine filter"))
                        ),
                        "CUSTOMER"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                String query = args.get("query") != null ? String.valueOf(args.get("query")).toLowerCase() : "";
                List<Map<String, Object>> restaurants = api.getList("/api/restaurants", ctx);
                return restaurants.stream()
                        .filter(r -> query.isEmpty()
                                || String.valueOf(r.getOrDefault("restaurantName", "")).toLowerCase().contains(query)
                                || String.valueOf(r.getOrDefault("cuisineType", "")).toLowerCase().contains(query))
                        .limit(12)
                        .toList();
            }
        };
    }

    @Bean
    public McpTool getCustomerProfileTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "get_customer_profile",
                        "Get the authenticated customer's safe profile details.",
                        Map.of("type", "object", "properties", Map.of()),
                        "CUSTOMER"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                Long customerId = requireCustomerId(ctx);
                Map<String, Object> user = api.getMap("/api/users/" + customerId, ctx);
                user.remove("password");
                return user;
            }
        };
    }

    @Bean
    public McpTool getMyFavoritesTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "get_my_favorites",
                        "Get the authenticated customer's liked/favorite food items with item details.",
                        Map.of("type", "object", "properties", Map.of()),
                        "CUSTOMER"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                Long customerId = requireCustomerId(ctx);
                List<Map<String, Object>> selected = api.getList("/api/swipes/customer/" + customerId + "/selected", ctx);
                return selected.stream()
                        .map(s -> {
                            Object foodId = s.get("foodId");
                            if (foodId != null) {
                                try {
                                    return api.getMap("/api/foods/" + foodId, ctx);
                                } catch (Exception ignored) {
                                }
                            }
                            return s;
                        })
                        .toList();
            }
        };
    }

    @Bean
    public McpTool cancelOrderTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "cancel_order",
                        "Cancel an eligible order belonging to the authenticated customer.",
                        Map.of(
                                "type", "object",
                                "properties", Map.of("orderId", Map.of("type", "integer", "description", "Order ID to cancel")),
                                "required", List.of("orderId")
                        ),
                        "CUSTOMER"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                Long customerId = requireCustomerId(ctx);
                Long orderId = parseOrderId(args);
                Map<String, Object> order = api.getMap("/api/orders/" + orderId, ctx);
                if (!String.valueOf(customerId).equals(String.valueOf(order.get("customerId")))) {
                    throw new SecurityException("You are not authorized to cancel this order");
                }
                return api.put("/api/orders/" + orderId + "/cancel", null, ctx);
            }
        };
    }

    @Bean
    public McpTool updateCartItemTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "update_cart_item",
                        "Set or update the quantity of a food item in the customer's cart.",
                        Map.of(
                                "type", "object",
                                "properties", Map.of(
                                        "foodId", Map.of("type", "integer", "description", "Food item ID"),
                                        "foodName", Map.of("type", "string", "description", "Food item name"),
                                        "quantity", Map.of("type", "integer", "description", "New quantity (1 or more)")
                                ),
                                "required", List.of("foodId", "quantity")
                        ),
                        "CUSTOMER"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                requireCustomerId(ctx);
                Long foodId = Long.valueOf(String.valueOf(args.get("foodId")));
                int quantity = Integer.parseInt(String.valueOf(args.get("quantity")));
                if (quantity < 1) {
                    throw new IllegalArgumentException("Quantity must be at least 1. Use remove_from_cart to remove.");
                }
                String foodName = args.get("foodName") != null ? String.valueOf(args.get("foodName")) : "Item #" + foodId;
                return Map.of(
                        "cartAction", Map.of(
                                "action", "UPDATE_QUANTITY",
                                "foodId", foodId,
                                "foodName", foodName,
                                "quantity", quantity
                        ),
                        "status", "UPDATED"
                );
            }
        };
    }

    @Bean
    public McpTool removeFromCartTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "remove_from_cart",
                        "Remove a food item from the customer's cart.",
                        Map.of(
                                "type", "object",
                                "properties", Map.of(
                                        "foodId", Map.of("type", "integer", "description", "Food item ID to remove"),
                                        "foodName", Map.of("type", "string")
                                ),
                                "required", List.of("foodId")
                        ),
                        "CUSTOMER"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                requireCustomerId(ctx);
                Long foodId = Long.valueOf(String.valueOf(args.get("foodId")));
                String foodName = args.get("foodName") != null ? String.valueOf(args.get("foodName")) : "Item #" + foodId;
                return Map.of(
                        "cartAction", Map.of(
                                "action", "REMOVE_ITEM",
                                "foodId", foodId,
                                "foodName", foodName
                        ),
                        "status", "REMOVED"
                );
            }
        };
    }

    @Bean
    public McpTool clearCartTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "clear_cart",
                        "Clear all items from the customer's cart.",
                        Map.of("type", "object", "properties", Map.of()),
                        "CUSTOMER"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                requireCustomerId(ctx);
                return Map.of(
                        "cartAction", Map.of("action", "CLEAR_CART"),
                        "status", "CLEARED"
                );
            }
        };
    }

    @Bean
    public McpTool getMyAddressesTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "get_my_addresses",
                        "Get all saved delivery addresses for the authenticated customer.",
                        Map.of("type", "object", "properties", Map.of()),
                        "CUSTOMER"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                Long customerId = requireCustomerId(ctx);
                return api.getList("/api/users/" + customerId + "/addresses", ctx);
            }
        };
    }

    @Bean
    public McpTool getMyNotificationsTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "get_my_notifications",
                        "Get recent notifications for the authenticated customer.",
                        Map.of("type", "object", "properties", Map.of()),
                        "CUSTOMER"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                Long customerId = requireCustomerId(ctx);
                return api.getList("/api/notifications/user/" + customerId, ctx);
            }
        };
    }

    @Bean
    public McpTool markNotificationReadTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "mark_notification_read",
                        "Mark a specific notification as read for the authenticated customer.",
                        Map.of(
                                "type", "object",
                                "properties", Map.of("notificationId", Map.of("type", "integer")),
                                "required", List.of("notificationId")
                        ),
                        "CUSTOMER"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                requireCustomerId(ctx);
                Object id = args.get("notificationId");
                if (id == null) {
                    throw new IllegalArgumentException("notificationId is required");
                }
                return api.put("/api/notifications/" + id + "/read", null, ctx);
            }
        };
    }

    @Bean
    public McpTool addToFavoritesTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "add_to_favorites",
                        "Add a food item to the authenticated customer's favorites (right swipe).",
                        Map.of(
                                "type", "object",
                                "properties", Map.of(
                                        "foodId", Map.of("type", "integer", "description", "Food item ID to add to favorites")
                                ),
                                "required", List.of("foodId")
                        ),
                        "CUSTOMER"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                Long customerId = requireCustomerId(ctx);
                Object foodId = args.get("foodId");
                if (foodId == null) {
                    throw new IllegalArgumentException("foodId is required");
                }
                return api.post("/api/swipes", Map.of(
                        "customerId", customerId,
                        "foodId", Long.valueOf(String.valueOf(foodId)),
                        "action", "RIGHT"
                ), ctx);
            }
        };
    }

    @Bean
    public McpTool addAddressTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "add_address",
                        "Add a new delivery address for the authenticated customer.",
                        Map.of(
                                "type", "object",
                                "properties", Map.of(
                                        "street", Map.of("type", "string"),
                                        "city", Map.of("type", "string"),
                                        "state", Map.of("type", "string"),
                                        "zipCode", Map.of("type", "string"),
                                        "country", Map.of("type", "string")
                                ),
                                "required", List.of("street", "city", "state", "zipCode")
                        ),
                        "CUSTOMER"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                Long customerId = requireCustomerId(ctx);
                return api.post("/api/users/" + customerId + "/addresses", args, ctx);
            }
        };
    }

    @Bean
    public McpTool updateProfileTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "update_profile",
                        "Update the authenticated customer's profile information (name, phone, etc.).",
                        Map.of(
                                "type", "object",
                                "properties", Map.of(
                                        "name", Map.of("type", "string"),
                                        "phone", Map.of("type", "string")
                                )
                        ),
                        "CUSTOMER"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                Long customerId = requireCustomerId(ctx);
                return api.put("/api/users/" + customerId, args, ctx);
            }
        };
    }

    @Bean
    public McpTool addToCartTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "add_to_cart",
                        "Add a food item to the authenticated customer's cart.",
                        Map.of(
                                "type", "object",
                                "properties", Map.of(
                                        "foodId", Map.of("type", "integer", "description", "Food item ID to add"),
                                        "foodName", Map.of("type", "string", "description", "Food item name"),
                                        "quantity", Map.of("type", "integer", "description", "Quantity to add (default 1)")
                                ),
                                "required", List.of("foodId")
                        ),
                        "CUSTOMER"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                requireCustomerId(ctx);
                Long foodId = Long.valueOf(String.valueOf(args.get("foodId")));
                int quantity = args.get("quantity") != null ? Integer.parseInt(String.valueOf(args.get("quantity"))) : 1;
                if (quantity < 1) {
                    quantity = 1;
                }
                Map<String, Object> food = api.getMap("/api/foods/" + foodId, ctx);
                String foodName = args.get("foodName") != null
                        ? String.valueOf(args.get("foodName"))
                        : String.valueOf(food.getOrDefault("foodName", "Item #" + foodId));
                return Map.of(
                        "cartAction", Map.of(
                                "action", "ADD_ITEM",
                                "foodId", foodId,
                                "foodName", foodName,
                                "quantity", quantity
                        ),
                        "food", food,
                        "status", "ADDED"
                );
            }
        };
    }

    @Bean
    public McpTool removeFromFavoritesTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "remove_from_favorites",
                        "Remove a food item from the authenticated customer's favorites.",
                        Map.of(
                                "type", "object",
                                "properties", Map.of(
                                        "foodId", Map.of("type", "integer", "description", "Food item ID to remove from favorites")
                                ),
                                "required", List.of("foodId")
                        ),
                        "CUSTOMER"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                Long customerId = requireCustomerId(ctx);
                String foodId = String.valueOf(args.get("foodId"));
                List<Map<String, Object>> selected = api.getList("/api/swipes/customer/" + customerId + "/selected", ctx);
                Map<String, Object> match = selected.stream()
                        .filter(s -> foodId.equals(String.valueOf(s.get("foodId"))))
                        .findFirst()
                        .orElseThrow(() -> new IllegalArgumentException("Food item #" + foodId + " is not in favorites"));
                Object swipeId = match.get("id");
                api.delete("/api/swipes/" + swipeId, ctx);
                return Map.of("status", "REMOVED", "foodId", foodId, "swipeId", swipeId);
            }
        };
    }

    @Bean
    public McpTool placeOrderTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "place_order",
                        "Place a new food order for the authenticated customer. Always confirm restaurant, items, and deliveryAddress with the user first.",
                        Map.of(
                                "type", "object",
                                "properties", Map.of(
                                        "restaurantId", Map.of("type", "integer", "description", "Restaurant ID"),
                                        "deliveryAddress", Map.of("type", "string", "description", "Full delivery address"),
                                        "items", Map.of(
                                                "type", "array",
                                                "description", "List of items with foodId and quantity",
                                                "items", Map.of(
                                                        "type", "object",
                                                        "properties", Map.of(
                                                                "foodId", Map.of("type", "integer"),
                                                                "quantity", Map.of("type", "integer")
                                                        ),
                                                        "required", List.of("foodId", "quantity")
                                                )
                                        )
                                ),
                                "required", List.of("restaurantId", "deliveryAddress", "items")
                        ),
                        "CUSTOMER"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                Long customerId = requireCustomerId(ctx);
                Map<String, Object> orderRequest = Map.of(
                        "customerId", customerId,
                        "restaurantId", Long.valueOf(String.valueOf(args.get("restaurantId"))),
                        "deliveryAddress", String.valueOf(args.get("deliveryAddress")),
                        "items", args.get("items")
                );
                return api.post("/api/orders", orderRequest, ctx);
            }
        };
    }
}
