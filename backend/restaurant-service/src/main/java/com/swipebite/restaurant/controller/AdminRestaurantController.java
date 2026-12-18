package com.swipebite.restaurant.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;

import com.swipebite.restaurant.mapper.RestaurantMapper;
import com.swipebite.restaurant.dto.RestaurantResponse;
import com.swipebite.restaurant.entity.Restaurant;
import com.swipebite.restaurant.repository.RestaurantRepository;
import com.swipebite.restaurant.service.RestaurantService;

@RestController
@RequestMapping("/api/admin/restaurants")
public class AdminRestaurantController {

    private static final List<String> ALLOWED_STATUSES = List.of(
            "PENDING", "APPROVED", "ACTIVE", "REJECTED", "SUSPENDED", "INACTIVE"
    );

    private final RestaurantService restaurantService;
    private final RestaurantRepository restaurantRepository;
    private final RestaurantMapper restaurantMapper;

    public AdminRestaurantController(
            RestaurantService restaurantService,
            RestaurantRepository restaurantRepository,
            RestaurantMapper restaurantMapper) {
        this.restaurantService = restaurantService;
        this.restaurantRepository = restaurantRepository;
        this.restaurantMapper = restaurantMapper;
    }

    @GetMapping
    public ResponseEntity<List<RestaurantResponse>> getAllRestaurants(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search) {
        List<RestaurantResponse> list = restaurantService.getAllRestaurants().stream()
                .filter(r -> status == null || status.isBlank()
                        || status.equalsIgnoreCase(r.getStatus()))
                .filter(r -> {
                    if (search == null || search.isBlank()) return true;
                    String q = search.trim().toLowerCase();
                    return (r.getRestaurantName() != null && r.getRestaurantName().toLowerCase().contains(q))
                            || (r.getEmail() != null && r.getEmail().toLowerCase().contains(q))
                            || (r.getOwnerId() != null && String.valueOf(r.getOwnerId()).contains(q));
                })
                .map(restaurantMapper::toResponse)
                .toList();
        return ResponseEntity.ok(list);
    }

    @GetMapping("/{id}")
    public ResponseEntity<RestaurantResponse> getRestaurant(@PathVariable Long id) {
        return ResponseEntity.ok(restaurantMapper.toResponse(restaurantService.getRestaurantById(id)));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<RestaurantResponse> updateStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        String rawStatus = body.get("status");
        if (rawStatus == null || rawStatus.isBlank()) {
            throw new IllegalArgumentException("Status is required");
        }
        String normalized = rawStatus.trim().toUpperCase();
        if (!ALLOWED_STATUSES.contains(normalized)) {
            throw new IllegalArgumentException("Invalid restaurant status: " + normalized);
        }

        Restaurant restaurant = restaurantService.getRestaurantById(id);
        restaurant.setStatus(normalized);
        Restaurant saved = restaurantRepository.save(restaurant);

        if (("SUSPENDED".equals(normalized) || "REJECTED".equals(normalized))
                && restaurant.getOwnerId() != null) {
            try {
                org.springframework.http.client.SimpleClientHttpRequestFactory factory =
                        new org.springframework.http.client.SimpleClientHttpRequestFactory();
                factory.setConnectTimeout(5000);
                factory.setReadTimeout(10000);
                RestTemplate restTemplate = new RestTemplate(factory);
                HttpHeaders headers = new HttpHeaders();
                if (authHeader != null && !authHeader.isBlank()) {
                    headers.set("Authorization", authHeader);
                }
                HttpEntity<Map<String, String>> entity = new HttpEntity<>(Map.of("status", "BLOCKED"), headers);
                restTemplate.exchange(
                        "http://localhost:8081/api/admin/users/" + restaurant.getOwnerId() + "/status",
                        HttpMethod.PATCH,
                        entity,
                        String.class
                );
            } catch (Exception e) {
                System.err.println("Failed to block owner account for restaurant " + id + ": " + e.getMessage());
            }
        }

        return ResponseEntity.ok(restaurantMapper.toResponse(saved));
    }
}
