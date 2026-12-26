package com.food.hub.owner;

import java.util.List;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateMenuItemAvailabilityRequest(
    @NotNull(message = "Availability flag is required.")
    Boolean available,

    @Size(max = 10, message = "At most 10 out-of-stock ingredients may be listed.")
    List<@Size(max = 80, message = "Ingredient name must be at most 80 characters.") String> outOfStockIngredients
) {
}
