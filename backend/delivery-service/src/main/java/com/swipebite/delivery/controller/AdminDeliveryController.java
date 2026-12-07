package com.swipebite.delivery.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.swipebite.delivery.dto.DeliveryResponse;
import com.swipebite.delivery.mapper.DeliveryMapper;
import com.swipebite.delivery.repository.DeliveryRepository;
import com.swipebite.delivery.service.DeliveryService;

@RestController
@RequestMapping("/api/admin/deliveries")
public class AdminDeliveryController {

    private final DeliveryRepository deliveryRepository;
    private final DeliveryMapper deliveryMapper;
    private final DeliveryService deliveryService;

    public AdminDeliveryController(
            DeliveryRepository deliveryRepository,
            DeliveryMapper deliveryMapper,
            DeliveryService deliveryService) {
        this.deliveryRepository = deliveryRepository;
        this.deliveryMapper = deliveryMapper;
        this.deliveryService = deliveryService;
    }

    @GetMapping
    public ResponseEntity<List<DeliveryResponse>> getAllDeliveries(
            @RequestParam(required = false) String deliveryStatus,
            @RequestParam(required = false) Long partnerId) {
        List<DeliveryResponse> list = deliveryRepository.findAll().stream()
                .filter(d -> deliveryStatus == null || deliveryStatus.isBlank()
                        || deliveryStatus.equalsIgnoreCase(d.getDeliveryStatus()))
                .filter(d -> partnerId == null || partnerId.equals(d.getDeliveryPartnerId()))
                .map(deliveryMapper::toResponse)
                .toList();
        return ResponseEntity.ok(list);
    }

    @GetMapping("/{id}")
    public ResponseEntity<DeliveryResponse> getDelivery(@PathVariable Long id) {
        return ResponseEntity.ok(deliveryService.getDeliveryById(id));
    }
}
