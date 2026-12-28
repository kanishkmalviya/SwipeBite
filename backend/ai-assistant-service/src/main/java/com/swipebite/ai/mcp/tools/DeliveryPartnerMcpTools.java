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
public class DeliveryPartnerMcpTools {

    private static final String TIMEZONE = "Asia/Kolkata";
    private final SwipeBiteApiClient api;

    public DeliveryPartnerMcpTools(SwipeBiteApiClient api) {
        this.api = api;
    }

    private Long requirePartnerId(McpToolContext ctx) {
        if (ctx.userId() == null) {
            throw new SecurityException("Authenticated delivery partner ID is required");
        }
        return ctx.userId();
    }

    @Bean
    public McpTool getMyDeliveriesTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "get_my_deliveries",
                        "Fetch all deliveries assigned to the authenticated delivery partner, optionally filtered by status.",
                        Map.of(
                                "type", "object",
                                "properties", Map.of(
                                        "status", Map.of("type", "string", "description", "Optional delivery status filter e.g. ASSIGNED, PICKED_UP, OUT_FOR_DELIVERY, DELIVERED")
                                )
                        ),
                        "DELIVERY_PARTNER"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                Long partnerId = requirePartnerId(ctx);
                String statusFilter = args.get("status") != null ? String.valueOf(args.get("status")).trim().toUpperCase() : "";
                List<Map<String, Object>> deliveries = api.getList("/api/deliveries/partner/" + partnerId, ctx);
                return deliveries.stream()
                        .filter(d -> statusFilter.isEmpty() || statusFilter.equalsIgnoreCase(String.valueOf(d.get("deliveryStatus"))))
                        .toList();
            }
        };
    }

    @Bean
    public McpTool getDeliveryDetailsForPartnerTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "get_delivery_details_for_partner",
                        "Get details for a specific delivery assigned to the authenticated delivery partner.",
                        Map.of(
                                "type", "object",
                                "properties", Map.of("deliveryId", Map.of("type", "integer")),
                                "required", List.of("deliveryId")
                        ),
                        "DELIVERY_PARTNER"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                Long partnerId = requirePartnerId(ctx);
                Object raw = args.get("deliveryId");
                if (raw == null) {
                    throw new IllegalArgumentException("deliveryId is required");
                }
                Map<String, Object> delivery = api.getMap("/api/deliveries/" + raw, ctx);
                if (!String.valueOf(partnerId).equals(String.valueOf(delivery.get("deliveryPartnerId")))) {
                    throw new SecurityException("You are not authorized to view this delivery");
                }
                return delivery;
            }
        };
    }

    @Bean
    public McpTool getPartnerDeliveryAnalyticsTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "get_partner_delivery_analytics",
                        "Get completed, pending, and status-grouped delivery summary for the authenticated delivery partner.",
                        Map.of("type", "object", "properties", Map.of()),
                        "DELIVERY_PARTNER"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                Long partnerId = requirePartnerId(ctx);
                List<Map<String, Object>> deliveries = api.getList("/api/deliveries/partner/" + partnerId, ctx);
                Map<String, Long> byStatus = deliveries.stream()
                        .collect(Collectors.groupingBy(
                                d -> String.valueOf(d.getOrDefault("deliveryStatus", "UNKNOWN")),
                                Collectors.counting()
                        ));
                long completed = byStatus.getOrDefault("DELIVERED", 0L);

                Map<String, Object> result = new LinkedHashMap<>();
                result.put("totalDeliveries", deliveries.size());
                result.put("completedDeliveries", completed);
                result.put("byStatus", byStatus);
                result.put("timezone", TIMEZONE);
                result.put("generatedAt", ZonedDateTime.now(ZoneId.of(TIMEZONE)).toString());
                return result;
            }
        };
    }

    @Bean
    public McpTool updatePartnerDeliveryStatusTool() {
        return new McpTool() {
            @Override
            public McpToolDefinition definition() {
                return new McpToolDefinition(
                        "update_partner_delivery_status",
                        "Update delivery status (PICKED_UP, OUT_FOR_DELIVERY, DELIVERED, FAILED) for a delivery assigned to the authenticated partner.",
                        Map.of(
                                "type", "object",
                                "properties", Map.of(
                                        "deliveryId", Map.of("type", "integer"),
                                        "status", Map.of("type", "string")
                                ),
                                "required", List.of("deliveryId", "status")
                        ),
                        "DELIVERY_PARTNER"
                );
            }

            @Override
            public Object execute(Map<String, Object> args, McpToolContext ctx) {
                Long partnerId = requirePartnerId(ctx);
                Object deliveryId = args.get("deliveryId");
                String status = String.valueOf(args.getOrDefault("status", "")).trim().toUpperCase();
                if (deliveryId == null || status.isEmpty()) {
                    throw new IllegalArgumentException("deliveryId and status are required");
                }
                Map<String, Object> delivery = api.getMap("/api/deliveries/" + deliveryId, ctx);
                if (!String.valueOf(partnerId).equals(String.valueOf(delivery.get("deliveryPartnerId")))) {
                    throw new SecurityException("You are not authorized to update this delivery");
                }
                return api.put("/api/deliveries/" + deliveryId + "/status?status=" + status, null, ctx);
            }
        };
    }
}
