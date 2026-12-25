package com.food.hub;

import java.math.BigDecimal;
import java.util.List;

public record MenuItemResponse(
    Long id,
    String name,
    List<String> ingredients,
    String category,
    BigDecimal price,
    boolean available,
    List<String> outOfStockIngredients
) {
}
