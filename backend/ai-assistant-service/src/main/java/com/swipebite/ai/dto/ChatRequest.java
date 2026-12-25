package com.swipebite.ai.dto;

import java.util.List;
import java.util.Map;

public record ChatRequest(
        String message,
        List<Map<String, String>> history,
        UserLocation location,
        CartSnapshot cart
) {
    public record CartItemSnapshot(
            Long foodId,
            String foodName,
            Double price,
            Integer quantity
    ) {}

    public record CartSnapshot(
            Long restaurantId,
            Integer itemCount,
            Double subtotal,
            List<CartItemSnapshot> items
    ) {}
    public record UserLocation(
            Double latitude,
            Double longitude,
            Double accuracy,
            Boolean trackingEnabled
    ) {
        public boolean isValid() {
            return Boolean.TRUE.equals(trackingEnabled)
                    && latitude != null && longitude != null
                    && !Double.isNaN(latitude) && !Double.isNaN(longitude)
                    && latitude >= -90.0 && latitude <= 90.0
                    && longitude >= -180.0 && longitude <= 180.0
                    && (accuracy == null || accuracy >= 0.0);
        }
    }
}
