package com.food.hub.owner;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import com.food.hub.order.CustomerOrder;
import com.food.hub.order.OrderItemResponse;
import com.food.hub.order.OrderStatus;
import com.food.hub.order.PaymentMethod;

public record OwnerOrderResponse(
    Long id,
    Long restaurantId,
    String restaurantName,
    String customerName,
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
    public static OwnerOrderResponse from(CustomerOrder order) {
        List<OrderItemResponse> itemResponses = order.getItems().stream()
            .map(OrderItemResponse::from)
            .toList();

        return new OwnerOrderResponse(
            order.getId(),
            order.getRestaurant().getId(),
            order.getRestaurantNameSnapshot(),
            order.getCustomer().getFullName(),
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
