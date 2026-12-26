package com.food.hub.auth;

public record AuthResponse(
    String token,
    String tokenType,
    long expiresIn,
    UserProfileResponse user
) {
}
