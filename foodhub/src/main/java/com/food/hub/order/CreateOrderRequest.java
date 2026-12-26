package com.food.hub.order;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

public record CreateOrderRequest(
    @NotNull(message = "Restaurant ID is required.")
    Long restaurantId,

    @NotNull(message = "Delivery address ID is required.")
    Long addressId,

    @NotEmpty(message = "Order must contain at least one item.")
    @Valid
    List<OrderItemRequest> items,

    @NotNull(message = "Payment method is required.")
    PaymentMethod paymentMethod
) {
}
