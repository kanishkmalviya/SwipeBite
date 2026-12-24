package com.swipebite.ai.mcp;

public record McpToolContext(
        Long userId,
        String role,
        String authorizationHeader,
        Double latitude,
        Double longitude,
        Double accuracy,
        boolean trackingEnabled
) {
    public McpToolContext(Long userId, String role, String authorizationHeader) {
        this(userId, role, authorizationHeader, null, null, null, false);
    }

    public boolean isAdmin() {
        return "ADMIN".equalsIgnoreCase(role);
    }

    public boolean isCustomer() {
        return "CUSTOMER".equalsIgnoreCase(role);
    }

    public boolean isRestaurant() {
        return "RESTAURANT".equalsIgnoreCase(role);
    }

    public boolean isDeliveryPartner() {
        return "DELIVERY_PARTNER".equalsIgnoreCase(role);
    }

    public boolean hasLiveLocation() {
        return trackingEnabled && latitude != null && longitude != null;
    }
}
