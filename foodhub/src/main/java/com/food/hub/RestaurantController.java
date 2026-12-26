package com.food.hub;

import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/restaurants")
public class RestaurantController {

    private final RestaurantRepository restaurantRepository;
    private final MenuItemRepository menuItemRepository;

    public RestaurantController(
        RestaurantRepository restaurantRepository,
        MenuItemRepository menuItemRepository
    ) {
        this.restaurantRepository = restaurantRepository;
        this.menuItemRepository = menuItemRepository;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<RestaurantResponse> getAllRestaurants() {
        return restaurantRepository.findAll(Sort.by(Sort.Direction.ASC, "id"))
            .stream()
            .map(RestaurantResponse::from)
            .toList();
    }

    @GetMapping("/{restaurantId}")
    @Transactional(readOnly = true)
    public RestaurantResponse getRestaurantById(@PathVariable Long restaurantId) {
        Restaurant restaurant = restaurantRepository.findById(restaurantId)
            .orElseThrow(() -> new ResourceNotFoundException("Restaurant " + restaurantId + " was not found."));
        return RestaurantResponse.from(restaurant);
    }

    @GetMapping("/{restaurantId}/menu")
    @Transactional(readOnly = true)
    public List<MenuItemResponse> getRestaurantMenu(@PathVariable Long restaurantId) {
        if (!restaurantRepository.existsById(restaurantId)) {
            throw new ResourceNotFoundException("Restaurant " + restaurantId + " was not found.");
        }

        return menuItemRepository.findByRestaurant_IdOrderByIdAsc(restaurantId)
            .stream()
            .map(item -> new MenuItemResponse(
                item.getId(),
                item.getName(),
                List.copyOf(item.getIngredients()),
                item.getCategory(),
                item.getPrice(),
                item.isAvailable(),
                List.copyOf(item.getOutOfStockIngredients())
            ))
            .toList();
    }
}
