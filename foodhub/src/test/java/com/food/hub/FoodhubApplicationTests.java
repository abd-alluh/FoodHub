package com.food.hub;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class FoodhubApplicationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private RestaurantRepository restaurantRepository;

    @Autowired
    private MenuItemRepository menuItemRepository;

    @Test
    void contextLoadsAgainstIsolatedTestDatabase() {
        String currentDatabase = jdbcTemplate.queryForObject("SELECT current_database()", String.class);
        assertThat(currentDatabase)
            .as("Automated tests must run against an isolated test database, never the primary 'foodhub' database.")
            .isNotNull()
            .isNotEqualTo("foodhub");
    }

    @Test
    void healthEndpointVerifiesDatabaseConnectivity() throws Exception {
        mockMvc.perform(get("/api/health"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("UP"))
            .andExpect(jsonPath("$.database").value("UP"));
    }

    @Test
    void restaurantEndpointsReturnDtosAndStructuredErrors() throws Exception {
        Restaurant restaurant = new Restaurant();
        restaurant.setName("Contract Test Kitchen");
        restaurant.setCuisine("Mediterranean");
        restaurant.setOpen(true);
        restaurant.setDeliveryFee(new BigDecimal("18.50"));
        Restaurant saved = restaurantRepository.save(restaurant);

        try {
            mockMvc.perform(get("/api/restaurants"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == " + saved.getId() + ")].name").value("Contract Test Kitchen"));

            mockMvc.perform(get("/api/restaurants/{id}", saved.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(saved.getId()))
                .andExpect(jsonPath("$.name").value("Contract Test Kitchen"))
                .andExpect(jsonPath("$.cuisine").value("Mediterranean"))
                .andExpect(jsonPath("$.open").value(true))
                .andExpect(jsonPath("$.deliveryFee").value(18.50));

            mockMvc.perform(get("/api/restaurants/{id}", 999_999L))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.title").value("Resource Not Found"))
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));

            mockMvc.perform(get("/api/restaurants/not-a-number"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title").value("Invalid Parameter"))
                .andExpect(jsonPath("$.code").value("INVALID_PARAMETER"));
        } finally {
            restaurantRepository.deleteById(saved.getId());
        }
    }

    @Test
    void menuEndpointSerializesIngredientsAndReturns404ForMissingRestaurant() throws Exception {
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

            mockMvc.perform(get("/api/restaurants/{id}/menu", 999_999L))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
        } finally {
            menuItemRepository.deleteById(savedItem.getId());
            restaurantRepository.deleteById(savedRestaurant.getId());
        }
    }

    @Test
    void corsAllowsConfiguredOriginAndRejectsUnknownOrigin() throws Exception {
        mockMvc.perform(options("/api/restaurants")
                .header("Origin", "http://localhost:4200")
                .header("Access-Control-Request-Method", "GET"))
            .andExpect(status().isOk())
            .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:4200"));

        mockMvc.perform(options("/api/restaurants")
                .header("Origin", "https://unauthorized.example")
                .header("Access-Control-Request-Method", "GET"))
            .andExpect(status().isForbidden());
    }
}
