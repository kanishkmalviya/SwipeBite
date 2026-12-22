
package com.swipebite.order.repository;

import java.util.List;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.swipebite.order.entity.Order;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {

    @EntityGraph(attributePaths = "items")
    List<Order> findByCustomerId(Long customerId);

    @EntityGraph(attributePaths = "items")
    List<Order> findByRestaurantId(Long restaurantId);
}
