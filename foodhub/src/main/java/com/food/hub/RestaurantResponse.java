package com.food.hub;

import java.math.BigDecimal;

public record RestaurantResponse(
    Long id,
    String name,
    String cuisine,
    boolean open,
    BigDecimal deliveryFee
) {
    public static RestaurantResponse from(Restaurant restaurant) {
        return new RestaurantResponse(
            restaurant.getId(),
            restaurant.getName(),
            restaurant.getCuisine(),
            restaurant.isOpen(),
            restaurant.getDeliveryFee()
        );
    }
}
