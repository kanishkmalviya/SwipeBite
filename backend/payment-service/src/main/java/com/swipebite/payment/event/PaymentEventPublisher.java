package com.swipebite.payment.event;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.swipebite.payment.entity.Payment;

@Service
public class PaymentEventPublisher {

    private static final Logger log = LoggerFactory.getLogger(PaymentEventPublisher.class);
    private static final String TOPIC = "payment-updated";

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;

    public PaymentEventPublisher(
            KafkaTemplate<String, String> kafkaTemplate,
            ObjectMapper objectMapper) {
        this.kafkaTemplate = kafkaTemplate;
        this.objectMapper = objectMapper;
    }

    public void publishPaymentEvent(Payment payment) {
        try {
            PaymentEvent event = new PaymentEvent(
                    payment.getId(),
                    payment.getOrderId(),
                    payment.getCustomerId(),
                    payment.getAmount(),
                    payment.getPaymentStatus()
            );

            String message = objectMapper.writeValueAsString(event);
            String key = payment.getOrderId() != null ? String.valueOf(payment.getOrderId()) : null;

            kafkaTemplate.send(TOPIC, key, message)
                    .whenComplete((result, ex) -> {
                        if (ex != null) {
                            log.error("KAFKA PAYMENT EVENT FAILED [orderId={}]: {}", key, ex.getMessage());
                        } else {
                            log.info("PAYMENT EVENT PUBLISHED SUCCESSFULLY: {}", message);
                        }
                    });
        } catch (JsonProcessingException e) {
            throw new RuntimeException("Unable to convert payment event into JSON", e);
        } catch (Exception e) {
            log.warn("KAFKA UNAVAILABLE for payment event [orderId={}]: {}", payment.getOrderId(), e.getMessage());
        }
    }
}
