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
public class AdminAnalyticsMcpTools {

    private static final String TIMEZONE = "Asia/Kolkata";
    private final SwipeBiteApiClient api;

    public AdminAnalyticsMcpTools(SwipeBiteApiClient api) {
        this.api = api;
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
    public McpTool getRevenueAnalyticsTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "get_revenue_analytics",
                        "Compute total order value and successfully collected payment revenue from SwipeBite.",
                        Map.of("type", "object", "properties", Map.of()),
                        "ADMIN"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                List<Map<String, Object>> orders = api.getList("/api/admin/orders", ctx);
                List<Map<String, Object>> payments = api.getList("/api/admin/payments", ctx);

                double totalOrderValue = orders.stream()
                        .mapToDouble(o -> toDouble(o.get("totalAmount")))
                        .sum();
                double collectedRevenue = payments.stream()
                        .filter(p -> "SUCCESS".equalsIgnoreCase(String.valueOf(p.get("paymentStatus"))))
                        .mapToDouble(p -> toDouble(p.get("amount")))
                        .sum();

                Map<String, Object> result = new LinkedHashMap<>();
                result.put("totalOrderValue", Math.round(totalOrderValue * 100.0) / 100.0);
                result.put("collectedRevenue", Math.round(collectedRevenue * 100.0) / 100.0);
                result.put("totalOrders", orders.size());
                result.put("successfulPayments", payments.stream()
                        .filter(p -> "SUCCESS".equalsIgnoreCase(String.valueOf(p.get("paymentStatus"))))
                        .count());
                result.put("timezone", TIMEZONE);
                result.put("generatedAt", ZonedDateTime.now(ZoneId.of(TIMEZONE)).toString());
                return result;
            }
        };
    }

    @Bean
    public McpTool getOrderAnalyticsTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "get_order_analytics",
                        "Get order counts grouped by orderStatus and cancellation rate.",
                        Map.of("type", "object", "properties", Map.of()),
                        "ADMIN"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                List<Map<String, Object>> orders = api.getList("/api/admin/orders", ctx);
                Map<String, Long> byStatus = orders.stream()
                        .collect(Collectors.groupingBy(
                                o -> String.valueOf(o.getOrDefault("orderStatus", "UNKNOWN")),
                                Collectors.counting()
                        ));
                long cancelled = byStatus.getOrDefault("CANCELLED", 0L);
                double cancellationRate = orders.isEmpty() ? 0.0 : Math.round((cancelled * 10000.0) / orders.size()) / 100.0;

                return Map.of(
                        "totalOrders", orders.size(),
                        "byStatus", byStatus,
                        "cancellationRatePercent", cancellationRate,
                        "timezone", TIMEZONE
                );
            }
        };
    }

    @Bean
    public McpTool getTopRestaurantsTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "get_top_restaurants",
                        "Get top-performing restaurants ranked by order count and order value.",
                        Map.of("type", "object", "properties", Map.of()),
                        "ADMIN"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                List<Map<String, Object>> orders = api.getList("/api/admin/orders", ctx);
                Map<String, List<Map<String, Object>>> grouped = orders.stream()
                        .collect(Collectors.groupingBy(o -> String.valueOf(o.getOrDefault("restaurantId", "unknown"))));

                return grouped.entrySet().stream()
                        .map(e -> Map.<String, Object>of(
                                "restaurantId", e.getKey(),
                                "orderCount", e.getValue().size(),
                                "totalOrderValue", Math.round(e.getValue().stream().mapToDouble(o -> toDouble(o.get("totalAmount"))).sum() * 100.0) / 100.0
                        ))
                        .sorted((a, b) -> Integer.compare((int) b.get("orderCount"), (int) a.get("orderCount")))
                        .limit(10)
                        .toList();
            }
        };
    }

    @Bean
    public McpTool getPaymentAnalyticsTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "get_payment_analytics",
                        "Get payment success, failure, and pending statistics.",
                        Map.of("type", "object", "properties", Map.of()),
                        "ADMIN"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                List<Map<String, Object>> payments = api.getList("/api/admin/payments", ctx);
                Map<String, Long> byStatus = payments.stream()
                        .collect(Collectors.groupingBy(
                                p -> String.valueOf(p.getOrDefault("paymentStatus", "UNKNOWN")),
                                Collectors.counting()
                        ));
                return Map.of(
                        "totalPayments", payments.size(),
                        "byStatus", byStatus,
                        "timezone", TIMEZONE
                );
            }
        };
    }

    @Bean
    public McpTool getDeliveryAnalyticsTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "get_delivery_analytics",
                        "Get delivery status breakdown and partner performance.",
                        Map.of("type", "object", "properties", Map.of()),
                        "ADMIN"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                List<Map<String, Object>> deliveries = api.getList("/api/admin/deliveries", ctx);
                Map<String, Long> byStatus = deliveries.stream()
                        .collect(Collectors.groupingBy(
                                d -> String.valueOf(d.getOrDefault("deliveryStatus", "UNKNOWN")),
                                Collectors.counting()
                        ));
                return Map.of(
                        "totalDeliveries", deliveries.size(),
                        "byStatus", byStatus,
                        "timezone", TIMEZONE
                );
            }
        };
    }

    @Bean
    public McpTool searchAdminUsersTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "search_admin_users",
                        "Search SwipeBite users by name, email, or role (ADMIN only).",
                        Map.of(
                                "type", "object",
                                "properties", Map.of("search", Map.of("type", "string"))
                        ),
                        "ADMIN"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                String q = args.get("search") != null ? String.valueOf(args.get("search")).trim() : "";
                String path = q.isEmpty() ? "/api/admin/users" : "/api/admin/users?search=" + q;
                return api.getList(path, ctx);
            }
        };
    }

    @Bean
    public McpTool getPendingRestaurantsTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "get_pending_restaurants",
                        "List restaurants awaiting admin approval (status=PENDING).",
                        Map.of("type", "object", "properties", Map.of()),
                        "ADMIN"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                return api.getList("/api/admin/restaurants?status=PENDING", ctx);
            }
        };
    }

    @Bean
    public McpTool updateRestaurantStatusTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "update_restaurant_status",
                        "Approve, reject, or suspend a restaurant (ADMIN only). Ask for confirmation before executing.",
                        Map.of(
                                "type", "object",
                                "properties", Map.of(
                                        "restaurantId", Map.of("type", "integer"),
                                        "status", Map.of("type", "string", "description", "APPROVED, REJECTED, or SUSPENDED")
                                ),
                                "required", List.of("restaurantId", "status")
                        ),
                        "ADMIN"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                Object id = args.get("restaurantId");
                String status = String.valueOf(args.getOrDefault("status", "")).trim().toUpperCase();
                if (id == null || status.isEmpty()) {
                    throw new IllegalArgumentException("restaurantId and status are required");
                }
                return api.patch("/api/admin/restaurants/" + id + "/status", Map.of("status", status), ctx);
            }
        };
    }

    @Bean
    public McpTool updateUserStatusTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "update_user_status",
                        "Activate or block a user account (ADMIN only). Ask for confirmation before executing.",
                        Map.of(
                                "type", "object",
                                "properties", Map.of(
                                        "userId", Map.of("type", "integer"),
                                        "status", Map.of("type", "string", "description", "ACTIVE or BLOCKED")
                                ),
                                "required", List.of("userId", "status")
                        ),
                        "ADMIN"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                Object id = args.get("userId");
                String status = String.valueOf(args.getOrDefault("status", "")).trim().toUpperCase();
                if (id == null || status.isEmpty()) {
                    throw new IllegalArgumentException("userId and status are required");
                }
                return api.patch("/api/admin/users/" + id + "/status", Map.of("status", status), ctx);
            }
        };
    }
}
