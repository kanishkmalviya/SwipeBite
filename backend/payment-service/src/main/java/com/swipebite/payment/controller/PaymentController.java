
package com.swipebite.payment.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.swipebite.payment.dto.PaymentFailureRequest;
import com.swipebite.payment.dto.PaymentRequest;
import com.swipebite.payment.dto.PaymentResponse;
import com.swipebite.payment.dto.RazorpayOrderResponse;
import com.swipebite.payment.dto.RazorpayVerifyRequest;
import com.swipebite.payment.service.PaymentService;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

        
    @PostMapping
    public ResponseEntity<PaymentResponse> createPayment(
            @RequestBody PaymentRequest request) {

        return ResponseEntity.ok(paymentService.createPayment(request));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PaymentResponse> getPaymentById(
            @PathVariable Long id) {

        return ResponseEntity.ok(paymentService.getPaymentById(id));
    }

    @GetMapping("/order/{orderId}")
    public ResponseEntity<PaymentResponse> getPaymentByOrderId(
            @PathVariable Long orderId) {

        return ResponseEntity.ok(paymentService.getPaymentByOrderId(orderId));
    }

    @GetMapping("/customer/{customerId}")
    public ResponseEntity<List<PaymentResponse>> getCustomerPayments(
            @PathVariable Long customerId) {

        return ResponseEntity.ok(paymentService.getCustomerPayments(customerId));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<PaymentResponse> updatePaymentStatus(
            @PathVariable Long id,
            @RequestParam String status) {
    	System.out.println("UPDATE PAYMENT API HIT");
        return ResponseEntity.ok(paymentService.updatePaymentStatus(id, status));
    }

    @PostMapping("/razorpay/create-order")
    public ResponseEntity<RazorpayOrderResponse> createRazorpayOrder(
            @RequestBody PaymentRequest request) {
        return ResponseEntity.ok(paymentService.createRazorpayOrder(request));
    }

    @PostMapping("/razorpay/verify")
    public ResponseEntity<PaymentResponse> verifyRazorpayPayment(
            @RequestBody RazorpayVerifyRequest request) {
        return ResponseEntity.ok(paymentService.verifyRazorpayPayment(request));
    }

    @PostMapping("/razorpay/failure")
    public ResponseEntity<PaymentResponse> recordRazorpayFailure(
            @RequestBody PaymentFailureRequest request) {
        return ResponseEntity.ok(paymentService.recordRazorpayFailure(request));
    }

    @PostMapping("/razorpay/webhook")
    public ResponseEntity<String> handleRazorpayWebhook(
            @RequestBody String rawPayload,
            @RequestHeader(value = "X-Razorpay-Signature", required = false) String signature) {
        paymentService.handleRazorpayWebhook(rawPayload, signature);
        return ResponseEntity.ok("OK");
    }
}
