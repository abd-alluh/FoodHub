package com.food.hub;

import java.util.List;

import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@CrossOrigin(origins = "http://localhost:4200")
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
    public List<Restaurant> getAllRestaurants() {
        return restaurantRepository.findAll();
    }

    @GetMapping("/{restaurantId}/menu")
    @Transactional(readOnly = true)
    public List<MenuItemResponse> getRestaurantMenu(@PathVariable Long restaurantId) {
        return menuItemRepository.findByRestaurant_Id(restaurantId)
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
