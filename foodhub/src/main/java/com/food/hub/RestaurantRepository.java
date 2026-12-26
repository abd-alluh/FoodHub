package com.food.hub;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface RestaurantRepository extends JpaRepository<Restaurant, Long> {

    Optional<Restaurant> findByOwner_Id(Long ownerId);

    boolean existsByIdAndOwner_Id(Long id, Long ownerId);
}
