package com.swipebite.order.service;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.swipebite.order.client.FoodCatalogClient;
import com.swipebite.order.client.RestaurantClient;
import com.swipebite.order.dto.FoodDetailsResponse;
import com.swipebite.order.dto.OrderItemRequest;
import com.swipebite.order.dto.OrderRequest;
import com.swipebite.order.dto.OrderResponse;
import com.swipebite.order.dto.OrderStatusUpdateRequest;
import com.swipebite.order.dto.RestaurantDetailsResponse;
import com.swipebite.order.entity.Order;
import com.swipebite.order.entity.OrderItem;
import com.swipebite.order.event.OrderEventPublisher;
import com.swipebite.order.exception.ResourceNotFoundException;
import com.swipebite.order.mapper.OrderMapper;
import com.swipebite.order.repository.OrderRepository;

import feign.FeignException;

@Service
public class OrderService {

    private static final Logger log = LoggerFactory.getLogger(OrderService.class);

    private static final Map<String, Set<String>> VALID_TRANSITIONS = Map.of(
            "PLACED", Set.of("CONFIRMED", "PREPARING", "PREPARED", "READY", "PICKED_UP", "CANCELLED"),
            "CONFIRMED", Set.of("PREPARING", "PREPARED", "READY", "PICKED_UP", "CANCELLED"),
            "PREPARING", Set.of("PREPARED", "READY", "PICKED_UP", "CANCELLED"),
            "PREPARED", Set.of("READY", "PICKED_UP", "OUT_FOR_DELIVERY", "CANCELLED"),
            "READY", Set.of("PICKED_UP", "OUT_FOR_DELIVERY", "CANCELLED"),
            "PICKED_UP", Set.of("OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"),
            "OUT_FOR_DELIVERY", Set.of("DELIVERED", "CANCELLED"),
            "DELIVERED", Set.of(),
            "CANCELLED", Set.of()
    );

    private final OrderEventPublisher orderEventPublisher;
    private final OrderRepository orderRepository;
    private final OrderMapper orderMapper;
    private final FoodCatalogClient foodCatalogClient;
    private final RestaurantClient restaurantClient;

    public OrderService(OrderRepository orderRepository,
            OrderMapper orderMapper,
            OrderEventPublisher orderEventPublisher,
            FoodCatalogClient foodCatalogClient,
            RestaurantClient restaurantClient) {

        this.orderRepository = orderRepository;
        this.orderMapper = orderMapper;
        this.orderEventPublisher = orderEventPublisher;
        this.foodCatalogClient = foodCatalogClient;
        this.restaurantClient = restaurantClient;
    }

    @Transactional
    public OrderResponse createOrder(OrderRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Order request is required");
        }
        if (request.getCustomerId() == null) {
            throw new IllegalArgumentException("Customer ID is required");
        }
        if (request.getRestaurantId() == null) {
            throw new IllegalArgumentException("Restaurant ID is required");
        }
        if (request.getDeliveryAddress() == null || request.getDeliveryAddress().isBlank()) {
            throw new IllegalArgumentException("Delivery address is required");
        }
        if (request.getItems() == null || request.getItems().isEmpty()) {
            throw new IllegalArgumentException("Order must contain at least one food item");
        }

        // Merge duplicate foodId items while preserving order
        Map<Long, Integer> mergedQuantities = new LinkedHashMap<>();
        for (OrderItemRequest itemRequest : request.getItems()) {
            if (itemRequest == null || itemRequest.getFoodId() == null) {
                throw new IllegalArgumentException("Food ID is required");
            }
            if (itemRequest.getQuantity() == null || itemRequest.getQuantity() <= 0) {
                throw new IllegalArgumentException("Quantity must be greater than zero");
            }
            mergedQuantities.merge(itemRequest.getFoodId(), itemRequest.getQuantity(), Integer::sum);
        }

        Long targetRestaurantId = request.getRestaurantId();
        Long targetOwnerId = resolveRestaurantOwnerId(targetRestaurantId);

        Order order = new Order();
        order.setCustomerId(request.getCustomerId());
        order.setRestaurantId(targetRestaurantId);
        order.setRestaurantOwnerId(targetOwnerId);
        order.setDeliveryAddress(request.getDeliveryAddress().trim());
        order.setOrderStatus("PLACED");
        order.setPaymentStatus("PENDING");

        BigDecimal totalAmount = BigDecimal.ZERO;

        for (Map.Entry<Long, Integer> entry : mergedQuantities.entrySet()) {
            Long foodId = entry.getKey();
            Integer quantity = entry.getValue();

            FoodDetailsResponse food;
            try {
                food = foodCatalogClient.getFoodById(foodId);
            } catch (FeignException.NotFound e) {
                throw new ResourceNotFoundException("Food item not found with ID: " + foodId);
            } catch (FeignException e) {
                log.error("Food catalog call failed for foodId={}: status={}", foodId, e.status(), e);
                throw new IllegalArgumentException(
                        "Unable to verify food item (ID: " + foodId + "). Please try again.");
            }
            if (food == null || food.getPrice() == null || food.getRestaurantId() == null) {
                throw new IllegalArgumentException("Invalid food item details for food ID: " + foodId);
            }
            if (!food.isAvailable()) {
                throw new IllegalArgumentException(food.getFoodName() + " is not available");
            }
            if (!food.getRestaurantId().equals(request.getRestaurantId())) {
                throw new IllegalArgumentException("All food items must belong to the same restaurant");
            }

            OrderItem item = new OrderItem();
            item.setFoodId(food.getId());
            item.setFoodName(food.getFoodName());
            item.setPrice(food.getPrice());
            item.setQuantity(quantity);

            BigDecimal subtotal = food.getPrice().multiply(BigDecimal.valueOf(quantity));
            item.setSubtotal(subtotal);
            item.setOrder(order);

            order.getItems().add(item);
            totalAmount = totalAmount.add(subtotal);
        }

        order.setTotalAmount(totalAmount);

        Order savedOrder = orderRepository.save(order);
        orderEventPublisher.publishOrderCreated(savedOrder);

        return orderMapper.toResponse(savedOrder);
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrderById(Long id) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + id));
        return orderMapper.toResponse(order);
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getCustomerOrders(Long customerId) {
        return orderRepository.findByCustomerId(customerId)
                .stream()
                .map(orderMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getRestaurantOrders(Long restaurantId) {
        return orderRepository.findByRestaurantId(restaurantId)
                .stream()
                .map(orderMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public OrderResponse updateOrderStatus(Long id, OrderStatusUpdateRequest request) {
        if (request == null || request.getOrderStatus() == null
                || request.getOrderStatus().isBlank()) {
            throw new IllegalArgumentException("Order status is required");
        }

        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + id));

        if (order.getRestaurantOwnerId() == null && order.getRestaurantId() != null) {
            order.setRestaurantOwnerId(resolveRestaurantOwnerId(order.getRestaurantId()));
        }

        String oldStatus = order.getOrderStatus() != null
                ? order.getOrderStatus().trim().toUpperCase()
                : "";
        String newStatus = request.getOrderStatus().trim().toUpperCase();

        // Idempotent: if already in requested status, return current state without error
        if (oldStatus.equals(newStatus)) {
            return orderMapper.toResponse(order);
        }

        validateStatusTransition(oldStatus, newStatus);

        order.setOrderStatus(newStatus);
        Order updatedOrder = orderRepository.save(order);

        orderEventPublisher.publishOrderStatusUpdated(updatedOrder, oldStatus);

        return orderMapper.toResponse(updatedOrder);
    }

    @Transactional
    public OrderResponse confirmOrderPayment(Long id, String paymentStatus) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + id));

        String incoming = paymentStatus != null ? paymentStatus.trim().toUpperCase() : "SUCCESS";
        String currentPayment = order.getPaymentStatus() != null
                ? order.getPaymentStatus().trim().toUpperCase()
                : "";

        if ("SUCCESS".equals(currentPayment) && "PENDING".equals(incoming)) {
            return orderMapper.toResponse(order);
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

        return orderMapper.toResponse(saved);
    }

    @Transactional
    public void cancelOrder(Long id) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + id));

        String oldStatus = order.getOrderStatus() != null
                ? order.getOrderStatus().trim().toUpperCase()
                : "";

        if ("DELIVERED".equals(oldStatus)) {
            throw new IllegalArgumentException("Delivered order cannot be cancelled");
        }
        if ("CANCELLED".equals(oldStatus)) {
            throw new IllegalArgumentException("Order is already cancelled");
        }

        if (order.getRestaurantOwnerId() == null && order.getRestaurantId() != null) {
            order.setRestaurantOwnerId(resolveRestaurantOwnerId(order.getRestaurantId()));
        }

        order.setOrderStatus("CANCELLED");
        Order updatedOrder = orderRepository.save(order);

        orderEventPublisher.publishOrderStatusUpdated(updatedOrder, oldStatus);
    }

    private void validateStatusTransition(String currentStatus, String newStatus) {
        if ("CANCELLED".equals(newStatus)
                && !"DELIVERED".equals(currentStatus)
                && !"CANCELLED".equals(currentStatus)) {
            return;
        }

        Set<String> allowedNextStatuses = VALID_TRANSITIONS.getOrDefault(currentStatus, Set.of());
        if (!allowedNextStatuses.contains(newStatus)) {
            throw new IllegalArgumentException(
                    "Invalid order status transition from " + currentStatus + " to " + newStatus);
        }
    }

    private RestaurantDetailsResponse resolveJuesRestaurant() {
        try {
            List<RestaurantDetailsResponse> all = restaurantClient.getAllRestaurants();
            if (all == null) {
                return null;
            }
            return all.stream()
                    .filter(r -> r.getRestaurantName() != null
                            && "Jues".equalsIgnoreCase(r.getRestaurantName().trim()))
                    .findFirst()
                    .orElse(null);
        } catch (Exception e) {
            log.warn("Could not resolve centralized Jues restaurant: {}", e.getMessage());
            return null;
        }
    }

    private Long resolveRestaurantOwnerId(Long restaurantId) {
        try {
            RestaurantDetailsResponse restaurant = restaurantClient.getRestaurantById(restaurantId);
            return restaurant != null ? restaurant.getOwnerId() : null;
        } catch (Exception e) {
            log.warn("Could not resolve ownerId for restaurant {}: {}", restaurantId, e.getMessage());
            return null;
        }
    }
}
