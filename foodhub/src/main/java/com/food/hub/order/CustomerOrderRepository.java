package com.food.hub.order;

import java.util.List;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CustomerOrderRepository extends JpaRepository<CustomerOrder, Long> {

    @EntityGraph(attributePaths = {"items", "restaurant"})
    List<CustomerOrder> findByCustomer_IdOrderByCreatedAtDescIdDesc(Long customerId);

    @EntityGraph(attributePaths = {"items", "restaurant", "customer"})
    List<CustomerOrder> findByRestaurant_IdOrderByCreatedAtDescIdDesc(Long restaurantId);

    @EntityGraph(attributePaths = {"items", "restaurant", "customer"})
    List<CustomerOrder> findByRestaurant_IdAndStatusOrderByCreatedAtDescIdDesc(Long restaurantId, OrderStatus status);
}
