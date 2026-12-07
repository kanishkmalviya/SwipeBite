
package com.swipebite.food.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.swipebite.food.dto.FoodItemResponse;
import com.swipebite.food.service.FoodItemService;

@RestController
@RequestMapping("/api/admin/foods")
public class AdminFoodController {

    private final FoodItemService foodItemService;

    public AdminFoodController(FoodItemService foodItemService) {
        this.foodItemService = foodItemService;
    }

    @GetMapping
    public ResponseEntity<List<FoodItemResponse>> getAllFoods(
            @RequestParam(required = false) Long restaurantId,
            @RequestParam(required = false) Boolean available,
            @RequestParam(required = false) String search) {

        List<FoodItemResponse> list = foodItemService.getAllFoodItems()
                .stream()
                .filter(f -> restaurantId == null || restaurantId.equals(f.getRestaurantId()))
                .filter(f -> available == null || f.isAvailable() == available)
                .filter(f -> {
                    if (search == null || search.isBlank()) return true;

                    String q = search.trim().toLowerCase();

                    return (f.getFoodName() != null && f.getFoodName().toLowerCase().contains(q))
                            || (f.getCategory() != null && f.getCategory().toLowerCase().contains(q));
                })
                .toList();

        return ResponseEntity.ok(list);
    }

    @GetMapping("/{id}")
    public ResponseEntity<FoodItemResponse> getFood(@PathVariable Long id) {

        FoodItemResponse item = foodItemService.getFoodById(id);

        return ResponseEntity.ok(item);
    }

    @PatchMapping("/{id}/availability")
    public ResponseEntity<FoodItemResponse> updateAvailability(
            @PathVariable Long id,
            @RequestBody Map<String, Boolean> body) {

        Boolean available = body.get("available");

        if (available == null) {
            throw new IllegalArgumentException("available flag is required");
        }

        FoodItemResponse updated = foodItemService.updateAvailability(id, available);

        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> deleteFood(@PathVariable Long id) {

        foodItemService.deleteFoodItem(id);

        return ResponseEntity.ok(Map.of("message", "Food item removed"));
    }
}
