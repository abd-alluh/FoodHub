package com.food.hub.order;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.food.hub.MenuItem;
import com.food.hub.MenuItemRepository;
import com.food.hub.ResourceNotFoundException;
import com.food.hub.Restaurant;
import com.food.hub.RestaurantRepository;
import com.food.hub.address.DeliveryAddress;
import com.food.hub.address.DeliveryAddressRepository;
import com.food.hub.auth.ConflictException;
import com.food.hub.auth.InvalidCredentialsException;
import com.food.hub.auth.UserAccount;
import com.food.hub.auth.UserAccountRepository;

@Service
public class OrderService {

    private final CustomerOrderRepository orderRepository;
    private final RestaurantRepository restaurantRepository;
    private final MenuItemRepository menuItemRepository;
    private final DeliveryAddressRepository addressRepository;
    private final UserAccountRepository userRepository;

    public OrderService(
        CustomerOrderRepository orderRepository,
        RestaurantRepository restaurantRepository,
        MenuItemRepository menuItemRepository,
        DeliveryAddressRepository addressRepository,
        UserAccountRepository userRepository
    ) {
        this.orderRepository = orderRepository;
        this.restaurantRepository = restaurantRepository;
        this.menuItemRepository = menuItemRepository;
        this.addressRepository = addressRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public OrderResponse createOrder(Long customerId, CreateOrderRequest request) {
        if (request.paymentMethod() != PaymentMethod.CASH) {
            throw new IllegalArgumentException("Only CASH payment is supported.");
        }

        UserAccount customer = userRepository.findById(customerId)
            .orElseThrow(InvalidCredentialsException::new);

        Restaurant restaurant = restaurantRepository.findById(request.restaurantId())
            .orElseThrow(() -> new ResourceNotFoundException("Restaurant " + request.restaurantId() + " was not found."));

        if (!restaurant.isOpen()) {
            throw new ConflictException(
                "RESTAURANT_CLOSED",
                "This restaurant is currently closed and cannot accept orders."
            );
        }

        DeliveryAddress address = addressRepository.findById(request.addressId())
            .orElseThrow(() -> new ResourceNotFoundException("Address " + request.addressId() + " was not found."));

        if (!address.getUser().getId().equals(customerId)) {
            throw new AccessDeniedException("You do not own address " + request.addressId() + ".");
        }

        Set<Long> seenIds = new HashSet<>();
        for (OrderItemRequest line : request.items()) {
            if (!seenIds.add(line.menuItemId())) {
                throw new IllegalArgumentException("Duplicate menu item ID " + line.menuItemId() + " in order.");
            }
        }

        Map<Long, MenuItem> itemsById = menuItemRepository.findAllById(seenIds).stream()
            .collect(Collectors.toMap(MenuItem::getId, Function.identity()));

        CustomerOrder order = new CustomerOrder();
        order.setCustomer(customer);
        order.setRestaurant(restaurant);
        order.setRestaurantNameSnapshot(restaurant.getName());
        order.setStatus(OrderStatus.PLACED);
        order.setPaymentMethod(PaymentMethod.CASH);
        order.setDeliveryAddressSnapshot(address.formatSnapshot());
        order.setPhoneSnapshot(address.getPhone());
        order.setDeliveryNotes(address.getNotes());

        BigDecimal subtotal = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        for (OrderItemRequest line : request.items()) {
            MenuItem menuItem = itemsById.get(line.menuItemId());
            if (menuItem == null) {
                throw new ResourceNotFoundException("Menu item " + line.menuItemId() + " was not found.");
            }
            if (!menuItem.getRestaurant().getId().equals(restaurant.getId())) {
                throw new IllegalArgumentException("All items in an order must belong to the same restaurant.");
            }
            if (!menuItem.isAvailable()) {
                throw new ConflictException(
                    "ITEM_UNAVAILABLE",
                    "Meal '" + menuItem.getName() + "' is currently unavailable."
                );
            }

            BigDecimal unitPrice = menuItem.getPrice().setScale(2, RoundingMode.HALF_UP);
            BigDecimal lineTotal = unitPrice
                .multiply(BigDecimal.valueOf(line.quantity()))
                .setScale(2, RoundingMode.HALF_UP);

            OrderItem orderItem = new OrderItem();
            orderItem.setMenuItem(menuItem);
            orderItem.setMealNameSnapshot(menuItem.getName());
            orderItem.setUnitPriceSnapshot(unitPrice);
            orderItem.setQuantity(line.quantity());
            orderItem.setLineTotal(lineTotal);

            order.addItem(orderItem);
            subtotal = subtotal.add(lineTotal);
        }

        BigDecimal deliveryFee = restaurant.getDeliveryFee().setScale(2, RoundingMode.HALF_UP);
        order.setSubtotal(subtotal);
        order.setDeliveryFee(deliveryFee);
        order.setTotal(subtotal.add(deliveryFee));

        CustomerOrder saved = orderRepository.save(order);
        return OrderResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getCustomerOrders(Long customerId) {
        return orderRepository.findByCustomer_IdOrderByCreatedAtDescIdDesc(customerId)
            .stream()
            .map(OrderResponse::from)
            .toList();
    }

    @Transactional(readOnly = true)
    public OrderResponse getCustomerOrderById(Long customerId, Long orderId) {
        CustomerOrder order = orderRepository.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order " + orderId + " was not found."));

        if (!order.getCustomer().getId().equals(customerId)) {
            throw new AccessDeniedException("You do not have permission to view order " + orderId + ".");
        }

        return OrderResponse.from(order);
    }
}
