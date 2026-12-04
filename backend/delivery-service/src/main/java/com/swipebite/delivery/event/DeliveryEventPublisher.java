package com.swipebite.delivery.event;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.swipebite.delivery.entity.Delivery;

@Service
public class DeliveryEventPublisher {

    private static final Logger log = LoggerFactory.getLogger(DeliveryEventPublisher.class);
    private static final String TOPIC = "delivery-updated";

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;

    public DeliveryEventPublisher(
            KafkaTemplate<String, String> kafkaTemplate,
            ObjectMapper objectMapper) {
        this.kafkaTemplate = kafkaTemplate;
        this.objectMapper = objectMapper;
    }

    public void publishDeliveryEvent(Delivery delivery) {
        try {
            DeliveryEvent event = new DeliveryEvent(
                    delivery.getId(),
                    delivery.getOrderId(),
                    delivery.getCustomerId(),
                    delivery.getRestaurantId(),
                    delivery.getRestaurantOwnerId(),
                    delivery.getDeliveryPartnerId(),
                    delivery.getDeliveryStatus()
            );

            String message = objectMapper.writeValueAsString(event);
            String key = String.valueOf(delivery.getOrderId());

            kafkaTemplate.send(TOPIC, key, message)
                    .whenComplete((result, ex) -> {
                        if (ex != null) {
                            log.error("DELIVERY EVENT FAILED [orderId={}]: {}", key, ex.getMessage());
                        } else {
                            log.info("DELIVERY EVENT PUBLISHED: {}", message);
                        }
                    });
        } catch (JsonProcessingException e) {
            throw new RuntimeException("Unable to convert delivery event into JSON", e);
        } catch (Exception e) {
            log.warn("KAFKA UNAVAILABLE for delivery event [orderId={}]: {}", delivery.getOrderId(), e.getMessage());
        }
    }
}
