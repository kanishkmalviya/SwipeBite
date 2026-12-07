package com.swipebite.gateway.event;

import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.swipebite.gateway.controller.SseController;

@Service
public class RealtimeEventConsumer {

    private static final Logger log = LoggerFactory.getLogger(RealtimeEventConsumer.class);

    private final SseController sseController;
    private final ObjectMapper objectMapper;

    public RealtimeEventConsumer(SseController sseController, ObjectMapper objectMapper) {
        this.sseController = sseController;
        this.objectMapper = objectMapper;
    }

    @KafkaListener(topics = "notification-created", groupId = "api-gateway-group")
    public void onNotificationCreated(String message) {
        Map<String, Object> payload = parsePayload(message);
        if (payload == null) {
            return;
        }
        Long userId = toLong(payload.get("userId"));
        if (userId != null) {
            sseController.sendToUser(userId, "notification", payload);
        }
    }

    @KafkaListener(topics = "payment-updated", groupId = "api-gateway-group")
    public void onPaymentUpdated(String message) {
        Map<String, Object> payload = parsePayload(message);
        if (payload == null) {
            return;
        }
        Long customerId = toLong(payload.get("customerId"));
        sseController.sendToUser(customerId, "payment-updated", payload);
        sseController.broadcastByRole("ADMIN", "payment-updated", payload);
    }

    @KafkaListener(topics = "order-created", groupId = "api-gateway-group")
    public void onOrderCreated(String message) {
        Map<String, Object> payload = parsePayload(message);
        if (payload == null) {
            return;
        }
        Long orderId = toLong(payload.get("orderId"));
        Long customerId = toLong(payload.get("customerId"));
        Long restaurantOwnerId = toLong(payload.get("restaurantOwnerId"));

        sseController.sendToUser(customerId, "order-created", payload);
        if (restaurantOwnerId != null && !restaurantOwnerId.equals(customerId)) {
            sseController.sendToUser(restaurantOwnerId, "order-created", payload);
        }
        // Broadcast to connected RESTAURANT and ADMIN dashboards so new orders show up immediately
        sseController.broadcastByRole("RESTAURANT", "order-created", payload);
        sseController.broadcastByRole("ADMIN", "order-created", payload);

        if (restaurantOwnerId == null) {
            sseController.broadcastByRole("RESTAURANT", "notification", Map.of(
                    "title", "New Order Received",
                    "message", "New order #" + orderId + " received",
                    "notificationType", "ORDER",
                    "referenceId", orderId != null ? orderId : 0L
            ));
        }
    }

    @KafkaListener(topics = "order-status-updated", groupId = "api-gateway-group")
    public void onOrderStatusUpdated(String message) {
        Map<String, Object> payload = parsePayload(message);
        if (payload == null) {
            return;
        }
        Long orderId = toLong(payload.get("orderId"));
        Long customerId = toLong(payload.get("customerId"));
        Long restaurantOwnerId = toLong(payload.get("restaurantOwnerId"));
        String newStatus = payload.get("newStatus") != null
                ? String.valueOf(payload.get("newStatus")).trim().toUpperCase()
                : "";

        sseController.sendToUser(customerId, "order-status-updated", payload);
        if (restaurantOwnerId != null && !restaurantOwnerId.equals(customerId)) {
            sseController.sendToUser(restaurantOwnerId, "order-status-updated", payload);
        }
        sseController.broadcastByRole("RESTAURANT", "order-status-updated", payload);
        sseController.broadcastByRole("ADMIN", "order-status-updated", payload);

        if ("READY".equals(newStatus)) {
            sseController.broadcastByRole("DELIVERY_PARTNER", "order-ready", payload);
            sseController.broadcastByRole("DELIVERY_PARTNER", "notification", Map.of(
                    "title", "Order Ready for Pickup",
                    "message", "Order #" + orderId + " is ready for pickup",
                    "notificationType", "DELIVERY",
                    "referenceId", orderId != null ? orderId : 0L
            ));
        }
    }

    @KafkaListener(topics = "delivery-updated", groupId = "api-gateway-group")
    public void onDeliveryUpdated(String message) {
        Map<String, Object> payload = parsePayload(message);
        if (payload == null) {
            return;
        }
        Long customerId = toLong(payload.get("customerId"));
        Long restaurantOwnerId = toLong(payload.get("restaurantOwnerId"));
        Long deliveryPartnerId = toLong(payload.get("deliveryPartnerId"));
        String deliveryStatus = payload.get("deliveryStatus") != null
                ? String.valueOf(payload.get("deliveryStatus")).trim().toUpperCase()
                : "";

        sseController.sendToUser(customerId, "delivery-updated", payload);
        if (restaurantOwnerId != null && !restaurantOwnerId.equals(customerId)) {
            sseController.sendToUser(restaurantOwnerId, "delivery-updated", payload);
        }
        sseController.broadcastByRole("RESTAURANT", "delivery-updated", payload);
        sseController.broadcastByRole("ADMIN", "delivery-updated", payload);

        if (deliveryPartnerId != null && !deliveryPartnerId.equals(customerId)
                && !deliveryPartnerId.equals(restaurantOwnerId)) {
            sseController.sendToUser(deliveryPartnerId, "delivery-updated", payload);
        }
        if ("PENDING".equals(deliveryStatus)) {
            sseController.broadcastByRole("DELIVERY_PARTNER", "delivery-available", payload);
        }
    }

    private Map<String, Object> parsePayload(String message) {
        try {
            return objectMapper.readValue(message, new TypeReference<Map<String, Object>>() {});
        } catch (Exception e) {
            log.warn("Failed to parse Kafka SSE event payload: {}", message, e);
            return null;
        }
    }

    private Long toLong(Object val) {
        if (val instanceof Number number) {
            return number.longValue();
        }
        if (val instanceof String str && !str.isBlank()) {
            try {
                return Long.parseLong(str.trim());
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }
}
