package com.food.hub.address;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateAddressRequest(
    @NotBlank(message = "Address label is required.")
    @Size(max = 60, message = "Label must be at most 60 characters.")
    String label,

    @NotBlank(message = "Street address is required.")
    @Size(min = 4, max = 255, message = "Street address must be between 4 and 255 characters.")
    String street,

    @NotBlank(message = "City is required.")
    @Size(max = 100, message = "City must be at most 100 characters.")
    String city,

    @NotBlank(message = "Phone number is required.")
    @Size(min = 7, max = 30, message = "Phone number must be between 7 and 30 characters.")
    String phone,

    @Size(max = 255, message = "Delivery notes must be at most 255 characters.")
    String notes
) {
}
