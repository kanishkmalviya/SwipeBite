package com.swipebite.ai.mcp;

public record McpToolContext(
        Long userId,
        String role,
        String authorizationHeader
) {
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
}
