package com.swipebite.order.event;

import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.swipebite.order.dto.OrderStatusUpdateRequest;
import com.swipebite.order.service.OrderService;

@Service
public class DeliveryEventConsumer {

    private static final Logger log = LoggerFactory.getLogger(DeliveryEventConsumer.class);

    private static final Set<String> SYNCABLE_DELIVERY_STATUSES = Set.of(
            "PICKED_UP",
            "OUT_FOR_DELIVERY",
            "DELIVERED"
    );

    private final OrderService orderService;
    private final ObjectMapper objectMapper;

    public DeliveryEventConsumer(OrderService orderService, ObjectMapper objectMapper) {
        this.orderService = orderService;
        this.objectMapper = objectMapper;
    }

    @KafkaListener(
            topics = "delivery-updated",
            groupId = "order-service-group"
    )
    public void consumeDeliveryEvent(String message) {
        log.info("ORDER SERVICE RECEIVED DELIVERY EVENT: {}", message);

        try {
            JsonNode node = objectMapper.readTree(message);
            if (!node.hasNonNull("orderId") || !node.hasNonNull("deliveryStatus")) {
                return;
            }

            Long orderId = node.get("orderId").asLong();
            String deliveryStatus = node.get("deliveryStatus").asText("").trim().toUpperCase();

            if (!SYNCABLE_DELIVERY_STATUSES.contains(deliveryStatus)) {
                return;
            }

            OrderStatusUpdateRequest req = new OrderStatusUpdateRequest();
            req.setOrderStatus(deliveryStatus);
            orderService.updateOrderStatus(orderId, req);

            log.info("Synced order {} status from delivery event -> {}", orderId, deliveryStatus);
        } catch (IllegalArgumentException e) {
            log.warn("Skipped syncing order status from delivery event: {}", e.getMessage());
        } catch (Exception e) {
            log.error("Failed to process delivery-updated event in order-service: {}", message, e);
        }
    }
}
