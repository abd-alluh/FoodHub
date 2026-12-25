package com.food.hub;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class FoodhubApplicationTests {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private RestaurantRepository restaurantRepository;

	@Autowired
	private MenuItemRepository menuItemRepository;

	@Test
	void contextLoads() {
	}

	@Test
	void menuEndpointSerializesIngredientsWithOpenInViewDisabled() throws Exception {
		Restaurant restaurant = new Restaurant();
		restaurant.setName("Test Kitchen");
		restaurant.setCuisine("Test");
		restaurant.setOpen(true);
		restaurant.setDeliveryFee(new BigDecimal("15.00"));
		Restaurant savedRestaurant = restaurantRepository.save(restaurant);

		MenuItem item = new MenuItem();
		item.setRestaurant(savedRestaurant);
		item.setName("Test Dish");
		item.setCategory("Mains");
		item.setPrice(new BigDecimal("99.50"));
		item.setAvailable(false);
		item.setIngredients(List.of("Tomato", "Basil"));
		item.setOutOfStockIngredients(List.of("Basil"));
		MenuItem savedItem = menuItemRepository.save(item);

		try {
			mockMvc.perform(get("/api/restaurants/{id}/menu", savedRestaurant.getId()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].name").value("Test Dish"))
				.andExpect(jsonPath("$[0].ingredients[0]").value("Tomato"))
				.andExpect(jsonPath("$[0].ingredients[1]").value("Basil"))
				.andExpect(jsonPath("$[0].outOfStockIngredients[0]").value("Basil"));
		} finally {
			menuItemRepository.deleteById(savedItem.getId());
			restaurantRepository.deleteById(savedRestaurant.getId());
		}
	}
}
