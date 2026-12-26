package com.food.hub.owner;

import java.util.List;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.food.hub.auth.JwtService;
import com.food.hub.order.OrderStatus;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/owner/orders")
public class OwnerOrderController {

    private final OwnerPortalService ownerPortalService;

    public OwnerOrderController(OwnerPortalService ownerPortalService) {
        this.ownerPortalService = ownerPortalService;
    }

    @GetMapping
    public List<OwnerOrderResponse> listIncomingOrders(
        @RequestParam(required = false) OrderStatus status,
        @AuthenticationPrincipal Jwt jwt
    ) {
        return ownerPortalService.listIncomingOrders(JwtService.extractUserId(jwt), status);
    }

    @PatchMapping("/{orderId}/status")
    public OwnerOrderResponse updateOrderStatus(
        @PathVariable Long orderId,
        @Valid @RequestBody UpdateOrderStatusRequest request,
        @AuthenticationPrincipal Jwt jwt
    ) {
        return ownerPortalService.updateOrderStatus(JwtService.extractUserId(jwt), orderId, request.status());
    }
}
