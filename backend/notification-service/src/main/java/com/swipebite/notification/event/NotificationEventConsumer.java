package com.swipebite.notification.event;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.swipebite.notification.dto.NotificationRequest;
import com.swipebite.notification.service.NotificationService;

@Service
public class NotificationEventConsumer {

    private static final Logger log = LoggerFactory.getLogger(NotificationEventConsumer.class);

    private final NotificationService notificationService;
    private final ObjectMapper objectMapper;

    public NotificationEventConsumer(
            NotificationService notificationService,
            ObjectMapper objectMapper) {
        this.notificationService = notificationService;
        this.objectMapper = objectMapper;
    }

    @KafkaListener(
            topics = "order-created",
            groupId = "notification-service-group"
    )
    public void consumeOrderCreatedEvent(String message) {
        try {
            JsonNode node = objectMapper.readTree(message);
            Long orderId = getLong(node, "orderId");
            Long customerId = getLong(node, "customerId");
            Long restaurantOwnerId = getLong(node, "restaurantOwnerId");
            String totalAmount = getText(node, "totalAmount");

            if (customerId != null) {
                createAndSave(
                        customerId,
                        "Order Placed",
                        "Your order #" + orderId + " has been placed successfully",
                        "ORDER",
                        orderId
                );
            }

            if (restaurantOwnerId != null) {
                String amountText = totalAmount != null ? " (Total: " + totalAmount + ")" : "";
                createAndSave(
                        restaurantOwnerId,
                        "New Order Received",
                        "New order #" + orderId + " received" + amountText,
                        "ORDER",
                        orderId
                );
            }
        } catch (Exception e) {
            log.error("Failed to process order-created notification: {}", message, e);
            throw new RuntimeException("Unable to process order-created event", e);
        }
    }

    @KafkaListener(
            topics = "order-status-updated",
            groupId = "notification-service-group"
    )
    public void consumeOrderStatusEvent(String message) {
        try {
            JsonNode node = objectMapper.readTree(message);
            String newStatus = getText(node, "newStatus");
            if (newStatus == null) {
                throw new IllegalArgumentException("Order status event does not contain newStatus");
            }

            Long orderId = getLong(node, "orderId");
            Long customerId = getLong(node, "customerId");
            Long restaurantOwnerId = getLong(node, "restaurantOwnerId");

            if (customerId != null) {
                createAndSave(
                        customerId,
                        "Order " + newStatus,
                        "Your order #" + orderId + " status has been updated to " + newStatus,
                        "ORDER",
                        orderId
                );
            }

            if (restaurantOwnerId != null && !restaurantOwnerId.equals(customerId)) {
                createAndSave(
                        restaurantOwnerId,
                        "Order " + newStatus,
                        "Order #" + orderId + " status is now " + newStatus,
                        "ORDER",
                        orderId
                );
            }
        } catch (Exception e) {
            log.error("Failed to process order-status-updated notification: {}", message, e);
            throw new RuntimeException("Unable to process order status event", e);
        }
    }

    @KafkaListener(
            topics = "payment-updated",
            groupId = "notification-service-group"
    )
    public void consumePaymentEvent(String message) {
        try {
            JsonNode node = objectMapper.readTree(message);
            String status = getText(node, "paymentStatus");
            if (status == null) {
                status = "UPDATED";
            }

            Long customerId = getLong(node, "customerId");
            Long paymentId = getLong(node, "paymentId");

            if (customerId != null) {
                createAndSave(
                        customerId,
                        "Payment " + status,
                        "Your payment status is " + status,
                        "PAYMENT",
                        paymentId
                );
            }
        } catch (Exception e) {
            log.error("Failed to process payment-updated notification: {}", message, e);
            throw new RuntimeException("Unable to process payment event", e);
        }
    }

    @KafkaListener(
            topics = "delivery-updated",
            groupId = "notification-service-group"
    )
    public void consumeDeliveryEvent(String message) {
        try {
            JsonNode node = objectMapper.readTree(message);
            String status = getText(node, "deliveryStatus");
            if (status == null) {
                status = "UPDATED";
            }

            Long deliveryId = getLong(node, "deliveryId");
            Long orderId = getLong(node, "orderId");
            Long customerId = getLong(node, "customerId");
            Long restaurantOwnerId = getLong(node, "restaurantOwnerId");
            Long deliveryPartnerId = getLong(node, "deliveryPartnerId");

            String orderLabel = orderId != null ? " for order #" + orderId : "";

            if (customerId != null) {
                createAndSave(
                        customerId,
                        "Delivery " + status,
                        "Your delivery" + orderLabel + " is " + status,
                        "DELIVERY",
                        deliveryId
                );
            }

            if (restaurantOwnerId != null && !restaurantOwnerId.equals(customerId)) {
                createAndSave(
                        restaurantOwnerId,
                        "Delivery " + status,
                        "Delivery" + orderLabel + " is " + status,
                        "DELIVERY",
                        deliveryId
                );
            }

            if (deliveryPartnerId != null && !deliveryPartnerId.equals(customerId)
                    && !deliveryPartnerId.equals(restaurantOwnerId)) {
                createAndSave(
                        deliveryPartnerId,
                        "Delivery " + status,
                        "Assigned delivery #" + deliveryId + orderLabel + " is " + status,
                        "DELIVERY",
                        deliveryId
                );
            }
        } catch (Exception e) {
            log.error("Failed to process delivery-updated notification: {}", message, e);
            throw new RuntimeException("Unable to process delivery event", e);
        }
    }

    private void createAndSave(
            Long userId,
            String title,
            String notificationMessage,
            String type,
            Long referenceId) {
        NotificationRequest request = new NotificationRequest();
        request.setUserId(userId);
        request.setTitle(title);
        request.setMessage(notificationMessage);
        request.setNotificationType(type);
        request.setReferenceId(referenceId);

        notificationService.createNotification(request);
        log.info("NOTIFICATION CREATED: User ID = {}, Type = {}, Reference ID = {}",
                userId, type, referenceId);
    }

    private Long getLong(JsonNode node, String fieldName) {
        JsonNode value = node.get(fieldName);
        if (value == null || value.isNull() || !value.canConvertToLong()) {
            return null;
        }
        return value.asLong();
    }

    private String getText(JsonNode node, String fieldName) {
        JsonNode value = node.get(fieldName);
        if (value == null || value.isNull()) {
            return null;
        }
        return value.asText();
    }
}
