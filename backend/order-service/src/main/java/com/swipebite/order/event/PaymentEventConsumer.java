package com.swipebite.order.event;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.swipebite.order.entity.Order;
import com.swipebite.order.exception.ResourceNotFoundException;
import com.swipebite.order.repository.OrderRepository;

@Service
public class PaymentEventConsumer {

    private static final Logger log = LoggerFactory.getLogger(PaymentEventConsumer.class);

    private final OrderRepository orderRepository;
    private final OrderEventPublisher orderEventPublisher;
    private final ObjectMapper objectMapper;

    public PaymentEventConsumer(
            OrderRepository orderRepository,
            OrderEventPublisher orderEventPublisher,
            ObjectMapper objectMapper) {
        this.orderRepository = orderRepository;
        this.orderEventPublisher = orderEventPublisher;
        this.objectMapper = objectMapper;
    }

    @Transactional
    @KafkaListener(
        topics = "payment-updated",
        groupId = "order-service-group"
    )
    public void consumePaymentEvent(String message) {
        log.info("ORDER SERVICE RECEIVED PAYMENT EVENT: {}", message);

        try {
            PaymentEvent event = objectMapper.readValue(message, PaymentEvent.class);
            if (event.getOrderId() == null || event.getPaymentStatus() == null) {
                log.warn("Ignoring incomplete payment event: {}", message);
                return;
            }

            Order order = orderRepository.findById(event.getOrderId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Order not found with id: " + event.getOrderId()));

            String incoming = event.getPaymentStatus().trim().toUpperCase();
            String current = order.getPaymentStatus() != null
                    ? order.getPaymentStatus().trim().toUpperCase()
                    : "";

            // Prevent out-of-order stale events from overwriting a terminal SUCCESS status with PENDING
            if ("SUCCESS".equals(current) && "PENDING".equals(incoming)) {
                log.info("Ignoring stale PENDING payment event for order {}", order.getId());
                return;
            }

            order.setPaymentStatus(incoming);

            boolean statusConfirmed = false;
            String oldOrderStatus = order.getOrderStatus();
            if ("SUCCESS".equals(incoming) && "PLACED".equalsIgnoreCase(oldOrderStatus)) {
                order.setOrderStatus("CONFIRMED");
                statusConfirmed = true;
            }

            Order saved = orderRepository.save(order);
            if (statusConfirmed) {
                orderEventPublisher.publishOrderStatusUpdated(saved, oldOrderStatus);
            }

            log.info("Order payment status updated: {} -> {} (orderStatus={})",
                    event.getOrderId(), incoming, saved.getOrderStatus());
        } catch (ResourceNotFoundException e) {
            log.error("Payment event references missing order: {}", e.getMessage());
        } catch (Exception e) {
            log.error("Failed to process payment-updated event: {}", message, e);
            throw new RuntimeException("Failed to process payment event", e);
        }
    }
}
