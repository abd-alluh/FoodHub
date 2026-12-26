package com.food.hub.order;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.food.hub.auth.JwtService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderResponse createOrder(
        @Valid @RequestBody CreateOrderRequest request,
        @AuthenticationPrincipal Jwt jwt
    ) {
        return orderService.createOrder(JwtService.extractUserId(jwt), request);
    }

    @GetMapping
    public List<OrderResponse> listMyOrders(@AuthenticationPrincipal Jwt jwt) {
        return orderService.getCustomerOrders(JwtService.extractUserId(jwt));
    }

    @GetMapping("/{orderId}")
    public OrderResponse getMyOrder(
        @PathVariable Long orderId,
        @AuthenticationPrincipal Jwt jwt
    ) {
        return orderService.getCustomerOrderById(JwtService.extractUserId(jwt), orderId);
    }
}
