package com.swipebite.order.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import com.swipebite.order.dto.OrderResponse;
import com.swipebite.order.mapper.OrderMapper;
import com.swipebite.order.repository.OrderRepository;
import com.swipebite.order.service.OrderService;

@RestController
@RequestMapping("/api/admin/orders")
public class AdminOrderController {

    private final OrderRepository orderRepository;
    private final OrderMapper orderMapper;
    private final OrderService orderService;

    public AdminOrderController(
            OrderRepository orderRepository,
            OrderMapper orderMapper,
            OrderService orderService) {
        this.orderRepository = orderRepository;
        this.orderMapper = orderMapper;
        this.orderService = orderService;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<List<OrderResponse>> getAllOrders(
            @RequestParam(required = false) String orderStatus,
            @RequestParam(required = false) String paymentStatus,
            @RequestParam(required = false) Long restaurantId,
            @RequestParam(required = false) Long customerId) {
        List<OrderResponse> list = orderRepository.findAll().stream()
                .filter(o -> orderStatus == null || orderStatus.isBlank()
                        || orderStatus.equalsIgnoreCase(o.getOrderStatus()))
                .filter(o -> paymentStatus == null || paymentStatus.isBlank()
                        || paymentStatus.equalsIgnoreCase(o.getPaymentStatus()))
                .filter(o -> restaurantId == null || restaurantId.equals(o.getRestaurantId()))
                .filter(o -> customerId == null || customerId.equals(o.getCustomerId()))
                .map(orderMapper::toResponse)
                .toList();
        return ResponseEntity.ok(list);
    }

    @GetMapping("/{id}")
    public ResponseEntity<OrderResponse> getOrder(@PathVariable Long id) {
        return ResponseEntity.ok(orderService.getOrderById(id));
    }
}
