package com.food.hub.owner;

import com.food.hub.order.OrderStatus;

import jakarta.validation.constraints.NotNull;

public record UpdateOrderStatusRequest(
    @NotNull(message = "Target order status is required.")
    OrderStatus status
) {
}
