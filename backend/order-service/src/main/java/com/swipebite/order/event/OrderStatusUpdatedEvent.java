//package com.swipebite.order.event;
//
//import java.time.LocalDateTime;
//
//public class OrderStatusUpdatedEvent {
//
//    private Long orderId;
//    private Long customerId;
//    private Long restaurantId;
//    private String oldStatus;
//    private String newStatus;
//    private LocalDateTime timestamp;
//
//    public OrderStatusUpdatedEvent() {
//    }
//
//    public OrderStatusUpdatedEvent(Long orderId, Long customerId,
//            Long restaurantId, String oldStatus,
//            String newStatus, LocalDateTime timestamp) {
//
//        this.orderId = orderId;
//        this.customerId = customerId;
//        this.restaurantId = restaurantId;
//        this.oldStatus = oldStatus;
//        this.newStatus = newStatus;
//        this.timestamp = timestamp;
//    }
//
//    public Long getOrderId() {
//        return orderId;
//    }
//
//    public void setOrderId(Long orderId) {
//        this.orderId = orderId;
//    }
//
//    public Long getCustomerId() {
//        return customerId;
//    }
//
//    public void setCustomerId(Long customerId) {
//        this.customerId = customerId;
//    }
//
//    public Long getRestaurantId() {
//        return restaurantId;
//    }
//
//    public void setRestaurantId(Long restaurantId) {
//        this.restaurantId = restaurantId;
//    }
//
//    public String getOldStatus() {
//        return oldStatus;
//    }
//
//    public void setOldStatus(String oldStatus) {
//        this.oldStatus = oldStatus;
//    }
//
//    public String getNewStatus() {
//        return newStatus;
//    }
//
//    public void setNewStatus(String newStatus) {
//        this.newStatus = newStatus;
//    }
//
//    public LocalDateTime getTimestamp() {
//        return timestamp;
//    }
//
//    public void setTimestamp(LocalDateTime timestamp) {
//        this.timestamp = timestamp;
//    }
//}


package com.swipebite.order.event;

import java.time.LocalDateTime;

public class OrderStatusUpdatedEvent {

    private Long orderId;
    private Long customerId;
    private Long restaurantId;
    private Long restaurantOwnerId;
    private String deliveryAddress;
    private String oldStatus;
    private String newStatus;
    private LocalDateTime timestamp;

    public OrderStatusUpdatedEvent() {
    }

    public OrderStatusUpdatedEvent(
            Long orderId,
            Long customerId,
            Long restaurantId,
            String deliveryAddress,
            String oldStatus,
            String newStatus,
            LocalDateTime timestamp) {
        this(orderId, customerId, restaurantId, null, deliveryAddress, oldStatus, newStatus, timestamp);
    }

    public OrderStatusUpdatedEvent(
            Long orderId,
            Long customerId,
            Long restaurantId,
            Long restaurantOwnerId,
            String deliveryAddress,
            String oldStatus,
            String newStatus,
            LocalDateTime timestamp) {

        this.orderId = orderId;
        this.customerId = customerId;
        this.restaurantId = restaurantId;
        this.restaurantOwnerId = restaurantOwnerId;
        this.deliveryAddress = deliveryAddress;
        this.oldStatus = oldStatus;
        this.newStatus = newStatus;
        this.timestamp = timestamp;
    }

    public Long getOrderId() {
        return orderId;
    }

    public void setOrderId(Long orderId) {
        this.orderId = orderId;
    }

    public Long getCustomerId() {
        return customerId;
    }

    public void setCustomerId(Long customerId) {
        this.customerId = customerId;
    }

    public Long getRestaurantId() {
        return restaurantId;
    }

    public void setRestaurantId(Long restaurantId) {
        this.restaurantId = restaurantId;
    }

    public String getDeliveryAddress() {
        return deliveryAddress;
    }

    public void setDeliveryAddress(String deliveryAddress) {
        this.deliveryAddress = deliveryAddress;
    }

    public String getOldStatus() {
        return oldStatus;
    }

    public void setOldStatus(String oldStatus) {
        this.oldStatus = oldStatus;
    }

    public String getNewStatus() {
        return newStatus;
    }

    public void setNewStatus(String newStatus) {
        this.newStatus = newStatus;
    }

    public LocalDateTime getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(LocalDateTime timestamp) {
        this.timestamp = timestamp;
    }

    public Long getRestaurantOwnerId() {
        return restaurantOwnerId;
    }

    public void setRestaurantOwnerId(Long restaurantOwnerId) {
        this.restaurantOwnerId = restaurantOwnerId;
    }
}