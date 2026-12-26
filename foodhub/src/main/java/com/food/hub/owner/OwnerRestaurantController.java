package com.food.hub.owner;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.food.hub.ResourceNotFoundException;
import com.food.hub.Restaurant;
import com.food.hub.RestaurantRepository;
import com.food.hub.RestaurantResponse;
import com.food.hub.auth.JwtService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/owner")
public class OwnerRestaurantController {

    private final RestaurantRepository restaurantRepository;
    private final OwnerPortalService ownerPortalService;

    public OwnerRestaurantController(
        RestaurantRepository restaurantRepository,
        OwnerPortalService ownerPortalService
    ) {
        this.restaurantRepository = restaurantRepository;
        this.ownerPortalService = ownerPortalService;
    }

    @GetMapping("/restaurant")
    public RestaurantResponse getOwnedRestaurant(@AuthenticationPrincipal Jwt jwt) {
        return ownerPortalService.getOwnedRestaurant(JwtService.extractUserId(jwt));
    }

    @PatchMapping("/restaurant/open")
    public RestaurantResponse updateOwnedRestaurantOpen(
        @Valid @RequestBody UpdateRestaurantOpenRequest request,
        @AuthenticationPrincipal Jwt jwt
    ) {
        return ownerPortalService.updateRestaurantOpen(JwtService.extractUserId(jwt), request.open());
    }

    @GetMapping("/restaurants/{restaurantId}")
    @Transactional(readOnly = true)
    public RestaurantResponse getOwnedRestaurantById(
        @PathVariable Long restaurantId,
        @AuthenticationPrincipal Jwt jwt
    ) {
        Long ownerId = JwtService.extractUserId(jwt);
        Restaurant restaurant = restaurantRepository.findById(restaurantId)
            .orElseThrow(() -> new ResourceNotFoundException("Restaurant " + restaurantId + " was not found."));

        if (restaurant.getOwner() == null || !restaurant.getOwner().getId().equals(ownerId)) {
            throw new AccessDeniedException("You do not own restaurant " + restaurantId + ".");
        }

        return RestaurantResponse.from(restaurant);
    }
}
