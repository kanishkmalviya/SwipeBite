package com.swipebite.payment.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.swipebite.payment.mapper.PaymentMapper;
import com.swipebite.payment.dto.PaymentResponse;
import com.swipebite.payment.repository.PaymentRepository;
import com.swipebite.payment.service.PaymentService;

@RestController
@RequestMapping("/api/admin/payments")
public class AdminPaymentController {

    private final PaymentRepository paymentRepository;
    private final PaymentMapper paymentMapper;
    private final PaymentService paymentService;

    public AdminPaymentController(
            PaymentRepository paymentRepository,
            PaymentMapper paymentMapper,
            PaymentService paymentService) {
        this.paymentRepository = paymentRepository;
        this.paymentMapper = paymentMapper;
        this.paymentService = paymentService;
    }

    @GetMapping
    public ResponseEntity<List<PaymentResponse>> getAllPayments(
            @RequestParam(required = false) String paymentStatus,
            @RequestParam(required = false) Long orderId) {
        List<PaymentResponse> list = paymentRepository.findAll().stream()
                .filter(p -> paymentStatus == null || paymentStatus.isBlank()
                        || paymentStatus.equalsIgnoreCase(p.getPaymentStatus()))
                .filter(p -> orderId == null || orderId.equals(p.getOrderId()))
                .map(paymentMapper::toResponse)
                .toList();
        return ResponseEntity.ok(list);
    }

    @GetMapping("/{id}")
    public ResponseEntity<PaymentResponse> getPayment(@PathVariable Long id) {
        return ResponseEntity.ok(paymentService.getPaymentById(id));
    }
}
