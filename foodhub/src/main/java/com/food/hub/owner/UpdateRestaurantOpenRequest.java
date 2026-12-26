package com.food.hub.owner;

import jakarta.validation.constraints.NotNull;

public record UpdateRestaurantOpenRequest(
    @NotNull(message = "Open status is required.")
    Boolean open
) {
}
