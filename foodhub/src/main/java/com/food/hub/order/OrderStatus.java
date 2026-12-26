package com.food.hub.order;

public enum OrderStatus {
    PLACED,
    ACCEPTED,
    PREPARING,
    READY,
    REJECTED;

    public boolean canTransitionTo(OrderStatus next) {
        if (next == null) {
            return false;
        }
        return switch (this) {
            case PLACED -> next == ACCEPTED || next == REJECTED;
            case ACCEPTED -> next == PREPARING;
            case PREPARING -> next == READY;
            case READY, REJECTED -> false;
        };
    }
}
