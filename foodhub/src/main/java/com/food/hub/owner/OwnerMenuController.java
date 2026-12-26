package com.food.hub.owner;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.food.hub.MenuItemResponse;
import com.food.hub.auth.JwtService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/owner/menu")
public class OwnerMenuController {

    private final OwnerPortalService ownerPortalService;

    public OwnerMenuController(OwnerPortalService ownerPortalService) {
        this.ownerPortalService = ownerPortalService;
    }

    @GetMapping
    public List<MenuItemResponse> listMenu(@AuthenticationPrincipal Jwt jwt) {
        return ownerPortalService.listMenu(JwtService.extractUserId(jwt));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MenuItemResponse createMenuItem(
        @Valid @RequestBody SaveMenuItemRequest request,
        @AuthenticationPrincipal Jwt jwt
    ) {
        return ownerPortalService.createMenuItem(JwtService.extractUserId(jwt), request);
    }

    @PutMapping("/{itemId}")
    public MenuItemResponse updateMenuItem(
        @PathVariable Long itemId,
        @Valid @RequestBody SaveMenuItemRequest request,
        @AuthenticationPrincipal Jwt jwt
    ) {
        return ownerPortalService.updateMenuItem(JwtService.extractUserId(jwt), itemId, request);
    }

    @PatchMapping("/{itemId}/availability")
    public MenuItemResponse updateAvailability(
        @PathVariable Long itemId,
        @Valid @RequestBody UpdateMenuItemAvailabilityRequest request,
        @AuthenticationPrincipal Jwt jwt
    ) {
        return ownerPortalService.updateMenuItemAvailability(JwtService.extractUserId(jwt), itemId, request);
    }
}
