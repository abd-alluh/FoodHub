package com.food.hub.order;

import java.math.BigDecimal;

public record OrderItemResponse(
    Long id,
    Long menuItemId,
    String mealName,
    BigDecimal unitPrice,
    int quantity,
    BigDecimal lineTotal
) {
    public static OrderItemResponse from(OrderItem item) {
        return new OrderItemResponse(
            item.getId(),
            item.getMenuItem() != null ? item.getMenuItem().getId() : null,
            item.getMealNameSnapshot(),
            item.getUnitPriceSnapshot(),
            item.getQuantity(),
            item.getLineTotal()
        );
    }
}
