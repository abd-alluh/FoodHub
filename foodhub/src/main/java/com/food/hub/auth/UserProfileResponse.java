package com.food.hub.auth;

public record UserProfileResponse(
    Long id,
    String fullName,
    String email,
    UserRole role,
    Long restaurantId
) {
}
