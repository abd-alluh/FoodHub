package com.food.hub.owner;

import java.math.BigDecimal;
import java.util.List;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record SaveMenuItemRequest(
    @NotBlank(message = "Meal name is required.")
    @Size(min = 2, max = 120, message = "Meal name must be between 2 and 120 characters.")
    String name,

    @NotBlank(message = "Category is required.")
    @Size(min = 2, max = 60, message = "Category must be between 2 and 60 characters.")
    String category,

    @NotNull(message = "Price is required.")
    @DecimalMin(value = "0.01", message = "Price must be greater than zero.")
    @Digits(integer = 8, fraction = 2, message = "Price must have at most 2 decimal places.")
    BigDecimal price,

    @NotEmpty(message = "At least one ingredient is required.")
    @Size(max = 20, message = "At most 20 ingredients are allowed.")
    List<@NotBlank(message = "Ingredient cannot be blank.") @Size(max = 80, message = "Ingredient must be at most 80 characters.") String> ingredients,

    Boolean available,

    @Size(max = 10, message = "At most 10 out-of-stock ingredients may be listed.")
    List<@Size(max = 80, message = "Out-of-stock ingredient must be at most 80 characters.") String> outOfStockIngredients
) {
}
