package com.food.hub.address;

public record AddressResponse(
    Long id,
    String label,
    String street,
    String city,
    String phone,
    String notes
) {
    public static AddressResponse from(DeliveryAddress address) {
        return new AddressResponse(
            address.getId(),
            address.getLabel(),
            address.getStreet(),
            address.getCity(),
            address.getPhone(),
            address.getNotes()
        );
    }
}
