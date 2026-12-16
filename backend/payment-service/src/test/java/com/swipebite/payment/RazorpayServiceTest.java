package com.swipebite.payment;

import static org.junit.jupiter.api.Assertions.*;

import java.nio.charset.StandardCharsets;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.junit.jupiter.api.Test;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.swipebite.payment.service.RazorpayService;

class RazorpayServiceTest {

    private static final String TEST_KEY_ID = "rzp_test_1234567890";
    private static final String TEST_KEY_SECRET = "test_secret_abcdef";
    private static final String TEST_WEBHOOK_SECRET = "webhook_secret_xyz";

    private String sign(String data, String secret) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        byte[] hash = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        StringBuilder hex = new StringBuilder(hash.length * 2);
        for (byte b : hash) {
            hex.append(String.format("%02x", b));
        }
        return hex.toString();
    }

    @Test
    void verifyPaymentSignature_returnsTrueForValidSignature() throws Exception {
        RazorpayService service = new RazorpayService(
                TEST_KEY_ID, TEST_KEY_SECRET, TEST_WEBHOOK_SECRET, "INR", new ObjectMapper());

        String orderId = "order_test_001";
        String paymentId = "pay_test_001";
        String signature = sign(orderId + "|" + paymentId, TEST_KEY_SECRET);

        assertTrue(service.verifyPaymentSignature(orderId, paymentId, signature));
    }

    @Test
    void verifyPaymentSignature_returnsFalseForTamperedSignature() throws Exception {
        RazorpayService service = new RazorpayService(
                TEST_KEY_ID, TEST_KEY_SECRET, TEST_WEBHOOK_SECRET, "INR", new ObjectMapper());

        String signature = sign("order_test_001|pay_test_001", TEST_KEY_SECRET);
        assertFalse(service.verifyPaymentSignature("order_test_001", "pay_test_999", signature));
        assertFalse(service.verifyPaymentSignature("order_test_001", "pay_test_001", "invalid_sig"));
    }

    @Test
    void verifyWebhookSignature_returnsTrueForValidWebhook() throws Exception {
        RazorpayService service = new RazorpayService(
                TEST_KEY_ID, TEST_KEY_SECRET, TEST_WEBHOOK_SECRET, "INR", new ObjectMapper());

        String payload = "{\"event\":\"payment.captured\"}";
        String signature = sign(payload, TEST_WEBHOOK_SECRET);

        assertTrue(service.verifyWebhookSignature(payload, signature));
        assertFalse(service.verifyWebhookSignature(payload, "wrong_sig"));
    }

    @Test
    void createRazorpayOrder_throwsWhenCredentialsMissing() {
        RazorpayService service = new RazorpayService("", "", "", "INR", new ObjectMapper());
        assertFalse(service.isConfigured());
        assertThrows(IllegalStateException.class, () -> service.createRazorpayOrder(1L, 50000L));
    }
}
