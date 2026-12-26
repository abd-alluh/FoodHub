package com.food.hub.order;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OrderResponse(
    Long id,
    Long restaurantId,
    String restaurantName,
    OrderStatus status,
    PaymentMethod paymentMethod,
    String deliveryAddress,
    String phone,
    String deliveryNotes,
    BigDecimal subtotal,
    BigDecimal deliveryFee,
    BigDecimal total,
    Instant createdAt,
    Instant updatedAt,
    List<OrderItemResponse> items
) {
    public static OrderResponse from(CustomerOrder order) {
        List<OrderItemResponse> itemResponses = order.getItems().stream()
            .map(OrderItemResponse::from)
            .toList();

        return new OrderResponse(
            order.getId(),
            order.getRestaurant().getId(),
            order.getRestaurantNameSnapshot(),
            order.getStatus(),
            order.getPaymentMethod(),
            order.getDeliveryAddressSnapshot(),
            order.getPhoneSnapshot(),
            order.getDeliveryNotes(),
            order.getSubtotal(),
            order.getDeliveryFee(),
            order.getTotal(),
            order.getCreatedAt(),
            order.getUpdatedAt(),
            itemResponses
        );
    }
}
