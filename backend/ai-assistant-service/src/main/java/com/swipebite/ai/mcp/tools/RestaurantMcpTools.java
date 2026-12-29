package com.swipebite.ai.mcp.tools;

import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.swipebite.ai.client.SwipeBiteApiClient;
import com.swipebite.ai.mcp.McpTool;
import com.swipebite.ai.mcp.McpToolContext;
import com.swipebite.ai.mcp.McpToolDefinition;

@Configuration
public class RestaurantMcpTools {

    private static final String TIMEZONE = "Asia/Kolkata";
    private final SwipeBiteApiClient api;

    public RestaurantMcpTools(SwipeBiteApiClient api) {
        this.api = api;
    }

    private Long requireOwnerId(McpToolContext ctx) {
        if (ctx.userId() == null) {
            throw new SecurityException("Authenticated restaurant owner ID is required");
        }
        return ctx.userId();
    }

    private List<Map<String, Object>> getOwnedRestaurants(McpToolContext ctx) {
        Long ownerId = requireOwnerId(ctx);
        List<Map<String, Object>> all = api.getList("/api/restaurants", ctx);
        return all.stream()
                .filter(r -> String.valueOf(ownerId).equals(String.valueOf(r.get("ownerId"))))
                .toList();
    }

    private double toDouble(Object val) {
        if (val == null) return 0.0;
        try {
            return Double.parseDouble(String.valueOf(val));
        } catch (NumberFormatException e) {
            return 0.0;
        }
    }

    @Bean
    public McpTool getMyRestaurantsTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "get_my_restaurants",
                        "Fetch all restaurants owned by the authenticated restaurant owner.",
                        Map.of("type", "object", "properties", Map.of()),
                        "RESTAURANT"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                return getOwnedRestaurants(ctx);
            }
        };
    }

    @Bean
    public McpTool getRestaurantOrdersTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "get_restaurant_orders",
                        "Fetch orders for the authenticated owner's restaurants, optionally filtered by status.",
                        Map.of(
                                "type", "object",
                                "properties", Map.of(
                                        "status", Map.of("type", "string", "description", "Optional order status filter e.g. PLACED, PREPARING, READY, DELIVERED")
                                )
                        ),
                        "RESTAURANT"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                String statusFilter = args.get("status") != null ? String.valueOf(args.get("status")).trim().toUpperCase() : "";
                List<Map<String, Object>> owned = getOwnedRestaurants(ctx);
                return owned.stream()
                        .flatMap(r -> api.getList("/api/orders/restaurant/" + r.get("id"), ctx).stream())
                        .filter(o -> statusFilter.isEmpty() || statusFilter.equalsIgnoreCase(String.valueOf(o.get("orderStatus"))))
                        .toList();
            }
        };
    }

    @Bean
    public McpTool getRestaurantMenuTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "get_restaurant_menu",
                        "Fetch all food items on the menu for the authenticated owner's restaurants.",
                        Map.of("type", "object", "properties", Map.of()),
                        "RESTAURANT"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                List<Map<String, Object>> owned = getOwnedRestaurants(ctx);
                return owned.stream()
                        .flatMap(r -> api.getList("/api/foods/restaurant/" + r.get("id"), ctx).stream())
                        .toList();
            }
        };
    }

    @Bean
    public McpTool getRestaurantAnalyticsTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "get_restaurant_analytics",
                        "Compute order counts, status breakdown, and revenue for the authenticated owner's restaurants.",
                        Map.of("type", "object", "properties", Map.of()),
                        "RESTAURANT"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                List<Map<String, Object>> owned = getOwnedRestaurants(ctx);
                List<Map<String, Object>> orders = owned.stream()
                        .flatMap(r -> api.getList("/api/orders/restaurant/" + r.get("id"), ctx).stream())
                        .toList();

                Map<String, Long> byStatus = orders.stream()
                        .collect(Collectors.groupingBy(
                                o -> String.valueOf(o.getOrDefault("orderStatus", "UNKNOWN")),
                                Collectors.counting()
                        ));
                double totalOrderValue = orders.stream()
                        .mapToDouble(o -> toDouble(o.get("totalAmount")))
                        .sum();
                double paidRevenue = orders.stream()
                        .filter(o -> "SUCCESS".equalsIgnoreCase(String.valueOf(o.get("paymentStatus"))))
                        .mapToDouble(o -> toDouble(o.get("totalAmount")))
                        .sum();

                Map<String, Object> result = new LinkedHashMap<>();
                result.put("restaurantCount", owned.size());
                result.put("totalOrders", orders.size());
                result.put("byStatus", byStatus);
                result.put("totalOrderValue", Math.round(totalOrderValue * 100.0) / 100.0);
                result.put("paidRevenue", Math.round(paidRevenue * 100.0) / 100.0);
                result.put("timezone", TIMEZONE);
                result.put("generatedAt", ZonedDateTime.now(ZoneId.of(TIMEZONE)).toString());
                return result;
            }
        };
    }

    @Bean
    public McpTool updateRestaurantOrderStatusTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "update_restaurant_order_status",
                        "Update an order status (e.g. CONFIRMED, PREPARING, READY, CANCELLED) for the authenticated owner's restaurant.",
                        Map.of(
                                "type", "object",
                                "properties", Map.of(
                                        "orderId", Map.of("type", "integer"),
                                        "status", Map.of("type", "string", "description", "CONFIRMED, PREPARING, READY, or CANCELLED")
                                ),
                                "required", List.of("orderId", "status")
                        ),
                        "RESTAURANT"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                Object orderId = args.get("orderId");
                String status = String.valueOf(args.getOrDefault("status", "")).trim().toUpperCase();
                if (orderId == null || status.isEmpty()) {
                    throw new IllegalArgumentException("orderId and status are required");
                }
                Map<String, Object> order = api.getMap("/api/orders/" + orderId, ctx);
                String restId = String.valueOf(order.get("restaurantId"));
                boolean owns = getOwnedRestaurants(ctx).stream()
                        .anyMatch(r -> restId.equals(String.valueOf(r.get("id"))));
                if (!owns) {
                    throw new SecurityException("You are not authorized to update this order");
                }
                return api.put("/api/orders/" + orderId + "/status", Map.of("orderStatus", status), ctx);
            }
        };
    }

    @Bean
    public McpTool toggleFoodAvailabilityTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "toggle_food_availability",
                        "Mark a food item available or unavailable for the authenticated owner's restaurant.",
                        Map.of(
                                "type", "object",
                                "properties", Map.of(
                                        "foodId", Map.of("type", "integer"),
                                        "available", Map.of("type", "boolean")
                                ),
                                "required", List.of("foodId", "available")
                        ),
                        "RESTAURANT"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                Object foodId = args.get("foodId");
                Object available = args.get("available");
                if (foodId == null || available == null) {
                    throw new IllegalArgumentException("foodId and available are required");
                }
                return api.patch("/api/foods/" + foodId + "/availability?available=" + available, null, ctx);
            }
        };
    }

    @Bean
    public McpTool addFoodItemTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "add_food_item",
                        "Add a new food item to the authenticated owner's restaurant menu.",
                        Map.of(
                                "type", "object",
                                "properties", Map.of(
                                        "restaurantId", Map.of("type", "integer"),
                                        "foodName", Map.of("type", "string"),
                                        "price", Map.of("type", "number"),
                                        "category", Map.of("type", "string"),
                                        "vegetarian", Map.of("type", "boolean"),
                                        "description", Map.of("type", "string")
                                ),
                                "required", List.of("restaurantId", "foodName", "price")
                        ),
                        "RESTAURANT"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                String restId = String.valueOf(args.get("restaurantId"));
                boolean owns = getOwnedRestaurants(ctx).stream()
                        .anyMatch(r -> restId.equals(String.valueOf(r.get("id"))));
                if (!owns) {
                    throw new SecurityException("You are not authorized to add items to this restaurant");
                }
                return api.post("/api/foods", args, ctx);
            }
        };
    }

    @Bean
    public McpTool deleteFoodItemTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "delete_food_item",
                        "Delete a food item from the authenticated owner's restaurant menu.",
                        Map.of(
                                "type", "object",
                                "properties", Map.of("foodId", Map.of("type", "integer")),
                                "required", List.of("foodId")
                        ),
                        "RESTAURANT"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                Object foodId = args.get("foodId");
                if (foodId == null) {
                    throw new IllegalArgumentException("foodId is required");
                }
                api.delete("/api/foods/" + foodId, ctx);
                return Map.of("status", "DELETED", "foodId", foodId);
            }
        };
    }
}
