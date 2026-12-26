package com.food.hub.owner;

import java.math.RoundingMode;
import java.util.List;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.food.hub.MenuItem;
import com.food.hub.MenuItemRepository;
import com.food.hub.MenuItemResponse;
import com.food.hub.ResourceNotFoundException;
import com.food.hub.Restaurant;
import com.food.hub.RestaurantRepository;
import com.food.hub.RestaurantResponse;
import com.food.hub.auth.ConflictException;
import com.food.hub.order.CustomerOrder;
import com.food.hub.order.CustomerOrderRepository;
import com.food.hub.order.OrderStatus;

@Service
public class OwnerPortalService {

    private final RestaurantRepository restaurantRepository;
    private final MenuItemRepository menuItemRepository;
    private final CustomerOrderRepository orderRepository;

    public OwnerPortalService(
        RestaurantRepository restaurantRepository,
        MenuItemRepository menuItemRepository,
        CustomerOrderRepository orderRepository
    ) {
        this.restaurantRepository = restaurantRepository;
        this.menuItemRepository = menuItemRepository;
        this.orderRepository = orderRepository;
    }

    @Transactional(readOnly = true)
    public RestaurantResponse getOwnedRestaurant(Long ownerId) {
        return RestaurantResponse.from(requireOwnedRestaurant(ownerId));
    }

    @Transactional
    public RestaurantResponse updateRestaurantOpen(Long ownerId, boolean open) {
        Restaurant restaurant = requireOwnedRestaurant(ownerId);
        restaurant.setOpen(open);
        return RestaurantResponse.from(restaurantRepository.save(restaurant));
    }

    @Transactional(readOnly = true)
    public List<OwnerOrderResponse> listIncomingOrders(Long ownerId, OrderStatus statusFilter) {
        Restaurant restaurant = requireOwnedRestaurant(ownerId);
        List<CustomerOrder> orders = statusFilter == null
            ? orderRepository.findByRestaurant_IdOrderByCreatedAtDescIdDesc(restaurant.getId())
            : orderRepository.findByRestaurant_IdAndStatusOrderByCreatedAtDescIdDesc(restaurant.getId(), statusFilter);

        return orders.stream()
            .map(OwnerOrderResponse::from)
            .toList();
    }

    @Transactional
    public OwnerOrderResponse updateOrderStatus(Long ownerId, Long orderId, OrderStatus targetStatus) {
        CustomerOrder order = orderRepository.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order " + orderId + " was not found."));

        Restaurant restaurant = order.getRestaurant();
        if (restaurant.getOwner() == null || !restaurant.getOwner().getId().equals(ownerId)) {
            throw new AccessDeniedException("You do not have permission to manage order " + orderId + ".");
        }

        if (!order.getStatus().canTransitionTo(targetStatus)) {
            throw new ConflictException(
                "INVALID_STATUS_TRANSITION",
                "Cannot transition order #" + order.getId() + " from " + order.getStatus() + " to " + targetStatus + "."
            );
        }

        order.setStatus(targetStatus);
        CustomerOrder saved = orderRepository.save(order);
        return OwnerOrderResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<MenuItemResponse> listMenu(Long ownerId) {
        Restaurant restaurant = requireOwnedRestaurant(ownerId);
        return menuItemRepository.findByRestaurant_IdOrderByIdAsc(restaurant.getId())
            .stream()
            .map(MenuItemResponse::from)
            .toList();
    }

    @Transactional
    public MenuItemResponse createMenuItem(Long ownerId, SaveMenuItemRequest request) {
        Restaurant restaurant = requireOwnedRestaurant(ownerId);
        boolean available = request.available() == null || request.available();

        MenuItem item = new MenuItem();
        item.setRestaurant(restaurant);
        item.setName(request.name().trim());
        item.setCategory(request.category().trim());
        item.setPrice(request.price().setScale(2, RoundingMode.HALF_UP));
        item.setAvailable(available);
        item.getIngredients().addAll(cleanStrings(request.ingredients()));
        if (!available) {
            item.getOutOfStockIngredients().addAll(cleanStrings(request.outOfStockIngredients()));
        }

        return MenuItemResponse.from(menuItemRepository.save(item));
    }

    @Transactional
    public MenuItemResponse updateMenuItem(Long ownerId, Long itemId, SaveMenuItemRequest request) {
        MenuItem item = requireOwnedMenuItem(ownerId, itemId);
        boolean available = request.available() == null ? item.isAvailable() : request.available();

        item.setName(request.name().trim());
        item.setCategory(request.category().trim());
        item.setPrice(request.price().setScale(2, RoundingMode.HALF_UP));
        item.setAvailable(available);

        item.getIngredients().clear();
        item.getIngredients().addAll(cleanStrings(request.ingredients()));

        item.getOutOfStockIngredients().clear();
        if (!available) {
            item.getOutOfStockIngredients().addAll(cleanStrings(request.outOfStockIngredients()));
        }

        return MenuItemResponse.from(menuItemRepository.save(item));
    }

    @Transactional
    public MenuItemResponse updateMenuItemAvailability(
        Long ownerId,
        Long itemId,
        UpdateMenuItemAvailabilityRequest request
    ) {
        MenuItem item = requireOwnedMenuItem(ownerId, itemId);
        boolean available = Boolean.TRUE.equals(request.available());
        item.setAvailable(available);

        item.getOutOfStockIngredients().clear();
        if (!available) {
            item.getOutOfStockIngredients().addAll(cleanStrings(request.outOfStockIngredients()));
        }

        return MenuItemResponse.from(menuItemRepository.save(item));
    }

    private Restaurant requireOwnedRestaurant(Long ownerId) {
        return restaurantRepository.findByOwner_Id(ownerId)
            .orElseThrow(() -> new ResourceNotFoundException("No restaurant is assigned to this owner account."));
    }

    private MenuItem requireOwnedMenuItem(Long ownerId, Long itemId) {
        MenuItem item = menuItemRepository.findById(itemId)
            .orElseThrow(() -> new ResourceNotFoundException("Menu item " + itemId + " was not found."));

        Restaurant restaurant = item.getRestaurant();
        if (restaurant.getOwner() == null || !restaurant.getOwner().getId().equals(ownerId)) {
            throw new AccessDeniedException("You do not have permission to manage menu item " + itemId + ".");
        }

        return item;
    }

    private List<String> cleanStrings(List<String> raw) {
        if (raw == null || raw.isEmpty()) {
            return List.of();
        }
        return raw.stream()
            .filter(value -> value != null && !value.isBlank())
            .map(String::trim)
            .distinct()
            .toList();
    }
}
