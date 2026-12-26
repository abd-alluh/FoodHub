package com.food.hub.order;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record OrderItemRequest(
    @NotNull(message = "Menu item ID is required.")
    Long menuItemId,

    @NotNull(message = "Quantity is required.")
    @Min(value = 1, message = "Quantity must be at least 1.")
    @Max(value = 20, message = "Quantity must be at most 20.")
    Integer quantity
) {
}
