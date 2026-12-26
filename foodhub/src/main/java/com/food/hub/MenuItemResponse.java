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
    public static MenuItemResponse from(MenuItem item) {
        return new MenuItemResponse(
            item.getId(),
            item.getName(),
            List.copyOf(item.getIngredients()),
            item.getCategory(),
            item.getPrice(),
            item.isAvailable(),
            List.copyOf(item.getOutOfStockIngredients())
        );
    }
}
