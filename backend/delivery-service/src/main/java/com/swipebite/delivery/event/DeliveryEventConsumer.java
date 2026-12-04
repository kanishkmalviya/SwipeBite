package com.swipebite.delivery.event;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.swipebite.delivery.service.DeliveryService;

@Service
public class DeliveryEventConsumer {

    private static final Logger log = LoggerFactory.getLogger(DeliveryEventConsumer.class);

    private final ObjectMapper objectMapper;
    private final DeliveryService deliveryService;

    public DeliveryEventConsumer(
            ObjectMapper objectMapper,
            DeliveryService deliveryService) {
        this.objectMapper = objectMapper;
        this.deliveryService = deliveryService;
    }

    @KafkaListener(
            topics = "order-created",
            groupId = "delivery-service-group"
    )
    public void consumeOrderCreatedEvent(String message) {
        try {
            JsonNode event = objectMapper.readTree(message);
            Long orderId = getRequiredLong(event, "orderId");
            Long customerId = getRequiredLong(event, "customerId");
            Long restaurantId = getRequiredLong(event, "restaurantId");
            Long restaurantOwnerId = getOptionalLong(event, "restaurantOwnerId");
            String deliveryAddress = event.path("deliveryAddress").asText(null);

            deliveryService.createDeliveryFromOrder(
                    orderId,
                    customerId,
                    restaurantId,
                    restaurantOwnerId,
                    deliveryAddress
            );

            log.info("ORDER CREATED EVENT PROCESSED. PENDING DELIVERY CREATED FOR ORDER: {}", orderId);
        } catch (Exception e) {
            log.error("FAILED TO PROCESS ORDER CREATED EVENT: {}", message, e);
        }
    }

    @KafkaListener(
            topics = "order-status-updated",
            groupId = "delivery-service-group"
    )
    public void consumeOrderStatusEvent(String message) {
        try {
            JsonNode event = objectMapper.readTree(message);
            String newStatus = event.path("newStatus").asText("");

            if (!"READY".equalsIgnoreCase(newStatus)) {
                return;
            }

            Long orderId = getRequiredLong(event, "orderId");
            Long customerId = getRequiredLong(event, "customerId");
            Long restaurantId = getRequiredLong(event, "restaurantId");
            Long restaurantOwnerId = getOptionalLong(event, "restaurantOwnerId");
            String deliveryAddress = event.path("deliveryAddress").asText(null);

            deliveryService.createDeliveryFromOrder(
                    orderId,
                    customerId,
                    restaurantId,
                    restaurantOwnerId,
                    deliveryAddress
            );

            log.info("ORDER READY EVENT PROCESSED. DELIVERY SYNCED FOR ORDER: {}", orderId);
        } catch (Exception e) {
            log.error("FAILED TO PROCESS ORDER STATUS EVENT: {}", message, e);
        }
    }

    private Long getRequiredLong(JsonNode event, String fieldName) {
        JsonNode value = event.get(fieldName);
        if (value == null || value.isNull() || !value.canConvertToLong()) {
            throw new IllegalArgumentException("Missing or invalid field: " + fieldName);
        }
        return value.asLong();
    }

    private Long getOptionalLong(JsonNode event, String fieldName) {
        JsonNode value = event.get(fieldName);
        if (value == null || value.isNull() || !value.canConvertToLong()) {
            return null;
        }
        return value.asLong();
    }
}
