package com.swipebite.order.event;

import java.time.LocalDateTime;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.swipebite.order.entity.Order;

@Service
public class OrderEventPublisher {

    private static final Logger log = LoggerFactory.getLogger(OrderEventPublisher.class);

    private static final String ORDER_CREATED_TOPIC = "order-created";
    private static final String ORDER_STATUS_UPDATED_TOPIC = "order-status-updated";

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;

    public OrderEventPublisher(
            KafkaTemplate<String, String> kafkaTemplate,
            ObjectMapper objectMapper) {
        this.kafkaTemplate = kafkaTemplate;
        this.objectMapper = objectMapper;
    }

    public void publishOrderCreated(Order order) {
        int itemCount = order.getItems() != null ? order.getItems().size() : 0;
        OrderCreatedEvent event = new OrderCreatedEvent(
                order.getId(),
                order.getCustomerId(),
                order.getRestaurantId(),
                order.getRestaurantOwnerId(),
                order.getDeliveryAddress(),
                itemCount,
                order.getTotalAmount(),
                order.getOrderStatus(),
                order.getCreatedAt()
        );
        publishAfterCommit(ORDER_CREATED_TOPIC, String.valueOf(order.getId()), event);
    }

    public void publishOrderStatusUpdated(Order order, String oldStatus) {
        OrderStatusUpdatedEvent event = new OrderStatusUpdatedEvent(
                order.getId(),
                order.getCustomerId(),
                order.getRestaurantId(),
                order.getRestaurantOwnerId(),
                order.getDeliveryAddress(),
                oldStatus,
                order.getOrderStatus(),
                LocalDateTime.now()
        );
        publishAfterCommit(ORDER_STATUS_UPDATED_TOPIC, String.valueOf(order.getId()), event);
    }

    private void publishAfterCommit(String topic, String key, Object event) {
        String message;
        try {
            message = objectMapper.writeValueAsString(event);
        } catch (JsonProcessingException e) {
            throw new RuntimeException("Unable to convert order event into JSON", e);
        }

        Runnable sendTask = () -> sendSync(topic, key, message);
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    sendTask.run();
                }
            });
        } else {
            sendTask.run();
        }
    }

    private void sendSync(String topic, String key, String message) {
        try {
            kafkaTemplate.send(topic, key, message)
                    .whenComplete((result, e) -> {
                        if (e != null) {
                            log.error("KAFKA EVENT FAILED: {} [key={}]", topic, key, e);
                        } else {
                            log.info("KAFKA EVENT PUBLISHED: {} [key={}] -> {}", topic, key, message);
                        }
                    });
        } catch (Exception e) {
            log.warn("KAFKA UNAVAILABLE for {} [key={}]: {}", topic, key, e.getMessage());
        }
    }
}
