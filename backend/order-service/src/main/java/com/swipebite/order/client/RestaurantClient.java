package com.swipebite.order.client;

import java.util.List;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import com.swipebite.order.dto.RestaurantDetailsResponse;

@FeignClient(
    name = "restaurant-service",
    url = "${restaurant-service.url:http://localhost:8082}"
)
public interface RestaurantClient {

    @GetMapping("/api/restaurants")
    List<RestaurantDetailsResponse> getAllRestaurants();

    @GetMapping("/api/restaurants/{id}")
    RestaurantDetailsResponse getRestaurantById(@PathVariable("id") Long id);
}
