
package com.swipebite.payment.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.swipebite.payment.dto.PaymentFailureRequest;
import com.swipebite.payment.dto.PaymentRequest;
import com.swipebite.payment.dto.PaymentResponse;
import com.swipebite.payment.dto.RazorpayOrderResponse;
import com.swipebite.payment.dto.RazorpayVerifyRequest;
import com.swipebite.payment.entity.Payment;
import com.swipebite.payment.event.PaymentEventPublisher;
import com.swipebite.payment.exception.ResourceNotFoundException;
import com.swipebite.payment.mapper.PaymentMapper;
import com.swipebite.payment.repository.PaymentRepository;

@Service
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final PaymentMapper paymentMapper;
    private final PaymentEventPublisher paymentEventPublisher;
    private final RazorpayService razorpayService;
    private final ObjectMapper objectMapper;
    private final String orderServiceUrl;

    public PaymentService(PaymentRepository paymentRepository,
                          PaymentMapper paymentMapper,
                          PaymentEventPublisher paymentEventPublisher,
                          RazorpayService razorpayService,
                          ObjectMapper objectMapper,
                          @Value("${order.service.url:http://localhost:8085}") String orderServiceUrl) {
        this.paymentRepository = paymentRepository;
        this.paymentMapper = paymentMapper;
        this.paymentEventPublisher = paymentEventPublisher;
        this.razorpayService = razorpayService;
        this.objectMapper = objectMapper;
        this.orderServiceUrl = orderServiceUrl;
    }


    public PaymentResponse createPayment(PaymentRequest request) {

        if (request.getOrderId() == null || request.getCustomerId() == null) {
            throw new IllegalArgumentException("Order ID and Customer ID are required");
        }

        if (request.getAmount() == null || request.getAmount().signum() <= 0) {
            throw new IllegalArgumentException("Amount must be greater than zero");
        }

        if (paymentRepository.existsByOrderId(request.getOrderId())) {
            throw new IllegalArgumentException("Payment already exists for this order");
        }

        Payment payment = paymentMapper.toEntity(request);
        Payment savedPayment = paymentRepository.save(payment);
        

        paymentEventPublisher.publishPaymentEvent(savedPayment);

        return paymentMapper.toResponse(savedPayment);
        

    }

    public PaymentResponse getPaymentById(Long id) {

        Payment payment = paymentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found"));

        return paymentMapper.toResponse(payment);
    }

    public PaymentResponse getPaymentByOrderId(Long orderId) {

        Payment payment = paymentRepository.findByOrderId(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found"));

        return paymentMapper.toResponse(payment);
    }

    public List<PaymentResponse> getCustomerPayments(Long customerId) {

        return paymentRepository.findByCustomerId(customerId)
                .stream()
                .map(paymentMapper::toResponse)
                .toList();
    }

    public PaymentResponse updatePaymentStatus(Long id, String status) {
    	System.out.println("UPDATE PAYMENT SERVICE HIT");
        Payment payment = paymentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found"));

        if (!status.equals("SUCCESS") && !status.equals("FAILED")) {
            throw new IllegalArgumentException("Status must be SUCCESS or FAILED");
        }

        payment.setPaymentStatus(status);

        if (status.equals("SUCCESS")) {
            payment.setTransactionId(UUID.randomUUID().toString());
        }

        Payment updatedPayment = paymentRepository.save(payment);

        paymentEventPublisher.publishPaymentEvent(updatedPayment);
        syncOrderPaymentDirect(updatedPayment.getOrderId(), updatedPayment.getPaymentStatus());

        return paymentMapper.toResponse(updatedPayment);
    }

    private void syncOrderPaymentDirect(Long orderId, String status) {
        if (orderId == null || status == null) {
            return;
        }
        try {
            RestTemplate restTemplate = new RestTemplate();
            restTemplate.put(
                    orderServiceUrl + "/api/orders/{id}/confirm-payment?status={status}",
                    null,
                    orderId,
                    status
            );
        } catch (Exception e) {
            System.err.println("Direct order-service payment sync skipped for order " + orderId + ": " + e.getMessage());
        }
    }

    @Transactional
    public RazorpayOrderResponse createRazorpayOrder(PaymentRequest request) {
        if (request.getOrderId() == null || request.getCustomerId() == null) {
            throw new IllegalArgumentException("Order ID and Customer ID are required");
        }
        if (request.getAmount() == null || request.getAmount().signum() <= 0) {
            throw new IllegalArgumentException("Amount must be greater than zero");
        }

        long amountInPaise = request.getAmount()
                .multiply(BigDecimal.valueOf(100))
                .setScale(0, RoundingMode.HALF_UP)
                .longValueExact();

        Optional<Payment> existingOpt = paymentRepository.findByOrderId(request.getOrderId());
        if (existingOpt.isPresent()) {
            Payment existing = existingOpt.get();
            if ("SUCCESS".equalsIgnoreCase(existing.getPaymentStatus())) {
                throw new IllegalArgumentException("Payment already completed for this order");
            }
            if ("PENDING".equalsIgnoreCase(existing.getPaymentStatus())
                    && existing.getRazorpayOrderId() != null
                    && !existing.getRazorpayOrderId().isBlank()) {
                return toRazorpayOrderResponse(existing, amountInPaise);
            }
            // Retry on FAILED or incomplete PENDING payment: issue a fresh Razorpay order
            String razorpayOrderId = razorpayService.createRazorpayOrder(request.getOrderId(), amountInPaise);
            existing.setPaymentMethod(request.getPaymentMethod() != null ? request.getPaymentMethod() : "RAZORPAY");
            existing.setPaymentStatus("PENDING");
            existing.setRazorpayOrderId(razorpayOrderId);
            existing.setCurrency(razorpayService.getCurrency());
            existing.setFailureReason(null);
            Payment saved = paymentRepository.save(existing);
            return toRazorpayOrderResponse(saved, amountInPaise);
        }

        String razorpayOrderId = razorpayService.createRazorpayOrder(request.getOrderId(), amountInPaise);
        Payment payment = paymentMapper.toEntity(request);
        if (payment.getPaymentMethod() == null || payment.getPaymentMethod().isBlank()) {
            payment.setPaymentMethod("RAZORPAY");
        }
        payment.setRazorpayOrderId(razorpayOrderId);
        payment.setCurrency(razorpayService.getCurrency());

        Payment saved = paymentRepository.save(payment);
        paymentEventPublisher.publishPaymentEvent(saved);

        return toRazorpayOrderResponse(saved, amountInPaise);
    }

    @Transactional
    public PaymentResponse verifyRazorpayPayment(RazorpayVerifyRequest request) {
        if (request.getRazorpayOrderId() == null || request.getRazorpayPaymentId() == null
                || request.getRazorpaySignature() == null) {
            throw new IllegalArgumentException("Razorpay orderId, paymentId, and signature are required");
        }

        Payment payment = paymentRepository.findByRazorpayOrderId(request.getRazorpayOrderId())
                .orElseGet(() -> {
                    if (request.getOrderId() == null) {
                        throw new ResourceNotFoundException("Payment not found for Razorpay order");
                    }
                    return paymentRepository.findByOrderId(request.getOrderId())
                            .orElseThrow(() -> new ResourceNotFoundException("Payment not found"));
                });

        // Idempotent: if already verified with the same payment ID, return immediately
        if ("SUCCESS".equalsIgnoreCase(payment.getPaymentStatus())) {
            return paymentMapper.toResponse(payment);
        }

        boolean valid = razorpayService.verifyPaymentSignature(
                request.getRazorpayOrderId(),
                request.getRazorpayPaymentId(),
                request.getRazorpaySignature()
        );

        if (!valid) {
            payment.setPaymentStatus("FAILED");
            payment.setFailureReason("Invalid Razorpay payment signature");
            Payment failed = paymentRepository.save(payment);
            paymentEventPublisher.publishPaymentEvent(failed);
            syncOrderPaymentDirect(failed.getOrderId(), "FAILED");
            throw new IllegalArgumentException("Invalid Razorpay payment signature");
        }

        payment.setPaymentStatus("SUCCESS");
        payment.setRazorpayPaymentId(request.getRazorpayPaymentId());
        payment.setRazorpaySignature(request.getRazorpaySignature());
        payment.setTransactionId(request.getRazorpayPaymentId());
        payment.setFailureReason(null);

        Payment updated = paymentRepository.save(payment);
        paymentEventPublisher.publishPaymentEvent(updated);
        syncOrderPaymentDirect(updated.getOrderId(), "SUCCESS");

        return paymentMapper.toResponse(updated);
    }

    @Transactional
    public PaymentResponse recordRazorpayFailure(PaymentFailureRequest request) {
        Payment payment = null;
        if (request.getRazorpayOrderId() != null && !request.getRazorpayOrderId().isBlank()) {
            payment = paymentRepository.findByRazorpayOrderId(request.getRazorpayOrderId()).orElse(null);
        }
        if (payment == null && request.getOrderId() != null) {
            payment = paymentRepository.findByOrderId(request.getOrderId())
                    .orElseThrow(() -> new ResourceNotFoundException("Payment not found"));
        }
        if (payment == null) {
            throw new ResourceNotFoundException("Payment not found");
        }

        if ("SUCCESS".equalsIgnoreCase(payment.getPaymentStatus())) {
            return paymentMapper.toResponse(payment);
        }

        payment.setPaymentStatus("FAILED");
        payment.setFailureReason(request.getReason() != null && !request.getReason().isBlank()
                ? request.getReason()
                : "Payment failed or cancelled by customer");

        Payment updated = paymentRepository.save(payment);
        paymentEventPublisher.publishPaymentEvent(updated);
        syncOrderPaymentDirect(updated.getOrderId(), "FAILED");

        return paymentMapper.toResponse(updated);
    }

    @Transactional
    public void handleRazorpayWebhook(String rawPayload, String signature) {
        if (!razorpayService.verifyWebhookSignature(rawPayload, signature)) {
            throw new IllegalArgumentException("Invalid Razorpay webhook signature");
        }

        try {
            JsonNode root = objectMapper.readTree(rawPayload);
            String event = root.path("event").asText("");
            JsonNode paymentEntity = root.path("payload").path("payment").path("entity");
            String razorpayOrderId = paymentEntity.path("order_id").asText("");
            String razorpayPaymentId = paymentEntity.path("id").asText("");

            if (razorpayOrderId.isEmpty()) {
                return;
            }

            Optional<Payment> paymentOpt = paymentRepository.findByRazorpayOrderId(razorpayOrderId);
            if (paymentOpt.isEmpty()) {
                return;
            }

            Payment payment = paymentOpt.get();
            if ("payment.captured".equals(event) || "order.paid".equals(event)) {
                if ("SUCCESS".equalsIgnoreCase(payment.getPaymentStatus())) {
                    return;
                }
                payment.setPaymentStatus("SUCCESS");
                if (!razorpayPaymentId.isEmpty()) {
                    payment.setRazorpayPaymentId(razorpayPaymentId);
                    payment.setTransactionId(razorpayPaymentId);
                }
                payment.setFailureReason(null);
                Payment saved = paymentRepository.save(payment);
                paymentEventPublisher.publishPaymentEvent(saved);
                syncOrderPaymentDirect(saved.getOrderId(), "SUCCESS");
            } else if ("payment.failed".equals(event)) {
                if ("SUCCESS".equalsIgnoreCase(payment.getPaymentStatus())
                        || "FAILED".equalsIgnoreCase(payment.getPaymentStatus())) {
                    return;
                }
                payment.setPaymentStatus("FAILED");
                String errorDesc = paymentEntity.path("error_description").asText("Payment failed");
                payment.setFailureReason(errorDesc);
                Payment saved = paymentRepository.save(payment);
                paymentEventPublisher.publishPaymentEvent(saved);
                syncOrderPaymentDirect(saved.getOrderId(), "FAILED");
            }
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalStateException("Failed to process Razorpay webhook", e);
        }
    }

    private RazorpayOrderResponse toRazorpayOrderResponse(Payment payment, long amountInPaise) {
        RazorpayOrderResponse response = new RazorpayOrderResponse();
        response.setPaymentId(payment.getId());
        response.setOrderId(payment.getOrderId());
        response.setRazorpayOrderId(payment.getRazorpayOrderId());
        response.setRazorpayKeyId(razorpayService.getKeyId());
        response.setAmountInPaise(amountInPaise);
        response.setCurrency(payment.getCurrency() != null ? payment.getCurrency() : "INR");
        response.setPaymentStatus(payment.getPaymentStatus());
        return response;
    }
}
