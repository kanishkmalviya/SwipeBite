package com.swipebite.payment.service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.Base64;
import java.util.Map;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

@Service
public class RazorpayService {

    private static final String RAZORPAY_ORDERS_URL = "https://api.razorpay.com/v1/orders";

    private final String keyId;
    private final String keySecret;
    private final String webhookSecret;
    private final String currency;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public RazorpayService(
            @Value("${razorpay.key-id:}") String keyId,
            @Value("${razorpay.key-secret:}") String keySecret,
            @Value("${razorpay.webhook-secret:}") String webhookSecret,
            @Value("${razorpay.currency:INR}") String currency,
            ObjectMapper objectMapper) {
        this.keyId = keyId != null ? keyId.trim() : "";
        this.keySecret = keySecret != null ? keySecret.trim() : "";
        this.webhookSecret = webhookSecret != null ? webhookSecret.trim() : "";
        this.currency = (currency != null && !currency.isBlank()) ? currency.trim() : "INR";
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }

    public String getKeyId() {
        return keyId;
    }

    public String getCurrency() {
        return currency;
    }

    public boolean isConfigured() {
        return !keyId.isEmpty() && !keySecret.isEmpty();
    }

    public boolean isWebhookConfigured() {
        return !webhookSecret.isEmpty();
    }

    public String createRazorpayOrder(Long orderId, long amountInPaise) {
        if (!isConfigured()) {
            throw new IllegalStateException(
                    "Razorpay credentials are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.");
        }

        try {
            Map<String, Object> payload = Map.of(
                    "amount", amountInPaise,
                    "currency", currency,
                    "receipt", "order_" + orderId,
                    "payment_capture", 1
            );
            String body = objectMapper.writeValueAsString(payload);
            String auth = Base64.getEncoder().encodeToString(
                    (keyId + ":" + keySecret).getBytes(StandardCharsets.UTF_8));

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(RAZORPAY_ORDERS_URL))
                    .timeout(Duration.ofSeconds(15))
                    .header("Content-Type", "application/json")
                    .header("Authorization", "Basic " + auth)
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new IllegalStateException(
                        "Razorpay order creation failed (HTTP " + response.statusCode() + "): " + response.body());
            }

            JsonNode json = objectMapper.readTree(response.body());
            String razorpayOrderId = json.path("id").asText("");
            if (razorpayOrderId.isEmpty()) {
                throw new IllegalStateException("Razorpay response missing order id");
            }
            return razorpayOrderId;
        } catch (IllegalStateException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalStateException("Failed to communicate with Razorpay: " + e.getMessage(), e);
        }
    }

    public boolean verifyPaymentSignature(String razorpayOrderId, String razorpayPaymentId, String razorpaySignature) {
        if (!isConfigured() || razorpayOrderId == null || razorpayPaymentId == null || razorpaySignature == null) {
            return false;
        }
        String data = razorpayOrderId + "|" + razorpayPaymentId;
        String expected = hmacSha256Hex(data, keySecret);
        return MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8),
                razorpaySignature.trim().getBytes(StandardCharsets.UTF_8));
    }

    public boolean verifyWebhookSignature(String rawPayload, String webhookSignature) {
        if (!isWebhookConfigured() || rawPayload == null || webhookSignature == null) {
            return false;
        }
        String expected = hmacSha256Hex(rawPayload, webhookSecret);
        return MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8),
                webhookSignature.trim().getBytes(StandardCharsets.UTF_8));
    }

    private String hmacSha256Hex(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            SecretKeySpec secretKeySpec = new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
            mac.init(secretKeySpec);
            byte[] hash = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(hash.length * 2);
            for (byte b : hash) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (Exception e) {
            throw new IllegalStateException("Failed to compute HMAC-SHA256", e);
        }
    }
}
