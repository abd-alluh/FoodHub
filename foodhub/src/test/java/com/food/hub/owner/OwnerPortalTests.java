package com.food.hub.owner;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import com.food.hub.MenuItem;
import com.food.hub.MenuItemRepository;
import com.food.hub.Restaurant;
import com.food.hub.RestaurantRepository;
import com.food.hub.address.DeliveryAddress;
import com.food.hub.address.DeliveryAddressRepository;
import com.food.hub.auth.UserAccount;
import com.food.hub.auth.UserAccountRepository;
import com.food.hub.auth.UserRole;
import com.food.hub.order.CustomerOrderRepository;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = "app.jwt.secret=test-only-jwt-signing-secret-must-be-at-least-32-bytes")
class OwnerPortalTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserAccountRepository userRepository;

    @Autowired
    private RestaurantRepository restaurantRepository;

    @Autowired
    private MenuItemRepository menuItemRepository;

    @Autowired
    private DeliveryAddressRepository addressRepository;

    @Autowired
    private CustomerOrderRepository orderRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Test
    void ownerCanProcessIncomingOrderLifecycleAndRejectInvalidTransitions() throws Exception {
        UserAccount owner = createUser("Kitchen Owner", "own-life-" + UUID.randomUUID() + "@example.com", "Pass123456!", UserRole.OWNER);
        UserAccount customer = createUser("Nour Hassan", "cust-life-" + UUID.randomUUID() + "@example.com", "Pass123456!", UserRole.CUSTOMER);
        Restaurant restaurant = createRestaurant("Lifecycle Grill", true, new BigDecimal("20.00"), owner);
        MenuItem meal = createMenuItem(restaurant, "Charcoal Kebab", new BigDecimal("140.00"), true);
        DeliveryAddress address = createAddress(customer, "Home", "12 Maadi Rd", "Cairo", "+201001112233");
        List<Long> orderIds = new ArrayList<>();

        try {
            String ownerToken = loginAndExtractToken(owner.getEmail(), "Pass123456!");
            String customerToken = loginAndExtractToken(customer.getEmail(), "Pass123456!");

            long order1Id = placeOrder(customerToken, restaurant.getId(), address.getId(), meal.getId(), 2);
            orderIds.add(order1Id);
            long order2Id = placeOrder(customerToken, restaurant.getId(), address.getId(), meal.getId(), 1);
            orderIds.add(order2Id);

            // Owner lists all incoming orders newest-first with customer name
            MvcResult listResult = mockMvc.perform(get("/api/owner/orders")
                    .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].id").value(order2Id))
                .andExpect(jsonPath("$[0].customerName").value("Nour Hassan"))
                .andExpect(jsonPath("$[1].id").value(order1Id))
                .andReturn();
            assertThat(objectMapper.readTree(listResult.getResponse().getContentAsString()).size()).isEqualTo(2);

            // BR-10: Invalid jumps from PLACED -> READY or PREPARING must return 409
            mockMvc.perform(patch("/api/owner/orders/{id}/status", order1Id)
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"status\":\"READY\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_STATUS_TRANSITION"));

            mockMvc.perform(patch("/api/owner/orders/{id}/status", order1Id)
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"status\":\"PREPARING\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_STATUS_TRANSITION"));

            // Happy lifecycle: PLACED -> ACCEPTED -> PREPARING -> READY
            mockMvc.perform(patch("/api/owner/orders/{id}/status", order1Id)
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"status\":\"ACCEPTED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACCEPTED"));

            // Cannot reject after accepting
            mockMvc.perform(patch("/api/owner/orders/{id}/status", order1Id)
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"status\":\"REJECTED\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_STATUS_TRANSITION"));

            mockMvc.perform(patch("/api/owner/orders/{id}/status", order1Id)
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"status\":\"PREPARING\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PREPARING"));

            mockMvc.perform(patch("/api/owner/orders/{id}/status", order1Id)
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"status\":\"READY\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("READY"));

            // Terminal READY cannot transition back
            mockMvc.perform(patch("/api/owner/orders/{id}/status", order1Id)
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"status\":\"PREPARING\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_STATUS_TRANSITION"));

            // Customer sees updated READY status on refresh
            mockMvc.perform(get("/api/orders/{id}", order1Id)
                    .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("READY"));

            // Rejection lifecycle: PLACED -> REJECTED (terminal)
            mockMvc.perform(patch("/api/owner/orders/{id}/status", order2Id)
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"status\":\"REJECTED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REJECTED"));

            mockMvc.perform(patch("/api/owner/orders/{id}/status", order2Id)
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"status\":\"ACCEPTED\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_STATUS_TRANSITION"));

            // Status filtering
            mockMvc.perform(get("/api/owner/orders?status=READY")
                    .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(order1Id));

            mockMvc.perform(get("/api/owner/orders?status=REJECTED")
                    .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(order2Id));
        } finally {
            orderIds.forEach(orderRepository::deleteById);
            addressRepository.deleteById(address.getId());
            menuItemRepository.deleteById(meal.getId());
            restaurantRepository.deleteById(restaurant.getId());
            userRepository.deleteById(customer.getId());
            userRepository.deleteById(owner.getId());
        }
    }

    @Test
    void ownerCanManageMenuAvailabilityCrudAndOpenStateWithLiveCheckoutEffect() throws Exception {
        UserAccount owner = createUser("Menu Owner", "own-menu-" + UUID.randomUUID() + "@example.com", "Pass123456!", UserRole.OWNER);
        UserAccount customer = createUser("Menu Customer", "cust-menu-" + UUID.randomUUID() + "@example.com", "Pass123456!", UserRole.CUSTOMER);
        Restaurant restaurant = createRestaurant("Chef Table", true, new BigDecimal("15.00"), owner);
        DeliveryAddress address = createAddress(customer, "Home", "9 Heliopolis St", "Cairo", "+201002223344");
        List<Long> orderIds = new ArrayList<>();
        List<Long> itemIds = new ArrayList<>();

        try {
            String ownerToken = loginAndExtractToken(owner.getEmail(), "Pass123456!");
            String customerToken = loginAndExtractToken(customer.getEmail(), "Pass123456!");

            // Validation rejects zero price and blank fields
            mockMvc.perform(post("/api/owner/menu")
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                        {"name":"","category":"Mains","price":0.00,"ingredients":[]}
                        """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));

            // Create a new meal
            MvcResult createdMeal = mockMvc.perform(post("/api/owner/menu")
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                        {
                          "name": "Truffle Risotto",
                          "category": "Mains",
                          "price": 150.00,
                          "ingredients": ["Arborio rice", "Truffle oil", "Parmesan"],
                          "available": true
                        }
                        """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Truffle Risotto"))
                .andExpect(jsonPath("$.price").value(150.00))
                .andExpect(jsonPath("$.available").value(true))
                .andReturn();

            long mealId = objectMapper.readTree(createdMeal.getResponse().getContentAsString()).get("id").asLong();
            itemIds.add(mealId);

            // Toggle unavailable with out-of-stock reason -> immediately blocks checkout (409)
            mockMvc.perform(patch("/api/owner/menu/{id}/availability", mealId)
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                        {"available":false,"outOfStockIngredients":["Truffle oil"]}
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.available").value(false))
                .andExpect(jsonPath("$.outOfStockIngredients[0]").value("Truffle oil"));

            mockMvc.perform(post("/api/orders")
                    .header("Authorization", "Bearer " + customerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(json(
                        "{\"restaurantId\":%d,\"addressId\":%d,\"paymentMethod\":\"CASH\",\"items\":[{\"menuItemId\":%d,\"quantity\":1}]}",
                        restaurant.getId(), address.getId(), mealId)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ITEM_UNAVAILABLE"));

            // Toggle back available -> clears outOfStockIngredients automatically
            mockMvc.perform(patch("/api/owner/menu/{id}/availability", mealId)
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"available\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.available").value(true))
                .andExpect(jsonPath("$.outOfStockIngredients.length()").value(0));

            // Customer places order at 150.00
            long orderId = placeOrder(customerToken, restaurant.getId(), address.getId(), mealId, 1);
            orderIds.add(orderId);

            // Edit meal via PUT (name, price, ingredients) -> succeeds & preserves old order snapshot
            mockMvc.perform(put("/api/owner/menu/{id}", mealId)
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                        {
                          "name": "Black Truffle Risotto",
                          "category": "Chef Specials",
                          "price": 199.50,
                          "ingredients": ["Arborio rice", "Black truffle", "Aged parmesan", "Butter"],
                          "available": true
                        }
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Black Truffle Risotto"))
                .andExpect(jsonPath("$.category").value("Chef Specials"))
                .andExpect(jsonPath("$.price").value(199.50))
                .andExpect(jsonPath("$.ingredients.length()").value(4));

            mockMvc.perform(get("/api/orders/{id}", orderId)
                    .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].mealName").value("Truffle Risotto"))
                .andExpect(jsonPath("$.items[0].unitPrice").value(150.00));

            // Close restaurant -> blocks customer checkout with 409 RESTAURANT_CLOSED
            mockMvc.perform(patch("/api/owner/restaurant/open")
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"open\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.open").value(false));

            mockMvc.perform(post("/api/orders")
                    .header("Authorization", "Bearer " + customerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(json(
                        "{\"restaurantId\":%d,\"addressId\":%d,\"paymentMethod\":\"CASH\",\"items\":[{\"menuItemId\":%d,\"quantity\":1}]}",
                        restaurant.getId(), address.getId(), mealId)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("RESTAURANT_CLOSED"));

            // Re-open restaurant
            mockMvc.perform(patch("/api/owner/restaurant/open")
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"open\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.open").value(true));
        } finally {
            orderIds.forEach(orderRepository::deleteById);
            addressRepository.deleteById(address.getId());
            itemIds.forEach(menuItemRepository::deleteById);
            restaurantRepository.deleteById(restaurant.getId());
            userRepository.deleteById(customer.getId());
            userRepository.deleteById(owner.getId());
        }
    }

    @Test
    void ownerEndpointsEnforceStrictCrossOwnerAndCustomerIsolation() throws Exception {
        UserAccount ownerA = createUser("Owner A", "own-iso-a-" + UUID.randomUUID() + "@example.com", "Pass123456!", UserRole.OWNER);
        UserAccount ownerB = createUser("Owner B", "own-iso-b-" + UUID.randomUUID() + "@example.com", "Pass123456!", UserRole.OWNER);
        UserAccount customer = createUser("Customer", "cust-iso-" + UUID.randomUUID() + "@example.com", "Pass123456!", UserRole.CUSTOMER);
        Restaurant restaurantA = createRestaurant("Kitchen A", true, new BigDecimal("20.00"), ownerA);
        Restaurant restaurantB = createRestaurant("Kitchen B", true, new BigDecimal("20.00"), ownerB);
        MenuItem mealA = createMenuItem(restaurantA, "Secret Shawarma", new BigDecimal("90.00"), true);
        DeliveryAddress address = createAddress(customer, "Home", "10 Nile St", "Cairo", "+201003334455");
        Long orderAId = null;

        try {
            // Anonymous -> 401
            mockMvc.perform(get("/api/owner/orders"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));

            mockMvc.perform(get("/api/owner/menu"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));

            String customerToken = loginAndExtractToken(customer.getEmail(), "Pass123456!");
            String ownerBToken = loginAndExtractToken(ownerB.getEmail(), "Pass123456!");

            orderAId = placeOrder(customerToken, restaurantA.getId(), address.getId(), mealA.getId(), 1);

            // Customer calling owner endpoints -> 403
            mockMvc.perform(get("/api/owner/orders").header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));

            mockMvc.perform(patch("/api/owner/orders/{id}/status", orderAId)
                    .header("Authorization", "Bearer " + customerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"status\":\"ACCEPTED\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));

            mockMvc.perform(patch("/api/owner/menu/{id}/availability", mealA.getId())
                    .header("Authorization", "Bearer " + customerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"available\":false}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));

            // Owner B sees empty orders list (never Owner A's order)
            mockMvc.perform(get("/api/owner/orders").header("Authorization", "Bearer " + ownerBToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));

            // Owner B cannot mutate Owner A's order or menu item (BR-09 -> 403)
            mockMvc.perform(patch("/api/owner/orders/{id}/status", orderAId)
                    .header("Authorization", "Bearer " + ownerBToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"status\":\"ACCEPTED\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));

            mockMvc.perform(patch("/api/owner/menu/{id}/availability", mealA.getId())
                    .header("Authorization", "Bearer " + ownerBToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"available\":false}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));

            mockMvc.perform(put("/api/owner/menu/{id}", mealA.getId())
                    .header("Authorization", "Bearer " + ownerBToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                        {"name":"Hijacked","category":"Grill","price":10.00,"ingredients":["Meat"],"available":true}
                        """))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));
        } finally {
            if (orderAId != null) {
                orderRepository.deleteById(orderAId);
            }
            addressRepository.deleteById(address.getId());
            menuItemRepository.deleteById(mealA.getId());
            restaurantRepository.deleteById(restaurantA.getId());
            restaurantRepository.deleteById(restaurantB.getId());
            userRepository.deleteById(customer.getId());
            userRepository.deleteById(ownerA.getId());
            userRepository.deleteById(ownerB.getId());
        }
    }

    private long placeOrder(String token, long restaurantId, long addressId, long mealId, int qty) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/orders")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(
                    "{\"restaurantId\":%d,\"addressId\":%d,\"paymentMethod\":\"CASH\",\"items\":[{\"menuItemId\":%d,\"quantity\":%d}]}",
                    restaurantId, addressId, mealId, qty)))
            .andExpect(status().isCreated())
            .andReturn();
        JsonNode body = objectMapper.readTree(result.getResponse().getContentAsString());
        return body.get("id").asLong();
    }

    private String json(String template, Object... args) {
        return String.format(Locale.ROOT, template, args);
    }

    private UserAccount createUser(String name, String email, String rawPassword, UserRole role) {
        UserAccount user = new UserAccount();
        user.setFullName(name);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setRole(role);
        return userRepository.save(user);
    }

    private Restaurant createRestaurant(String name, boolean open, BigDecimal deliveryFee, UserAccount owner) {
        Restaurant restaurant = new Restaurant();
        restaurant.setName(name);
        restaurant.setCuisine("Grill");
        restaurant.setOpen(open);
        restaurant.setDeliveryFee(deliveryFee);
        restaurant.setOwner(owner);
        return restaurantRepository.save(restaurant);
    }

    private MenuItem createMenuItem(Restaurant restaurant, String name, BigDecimal price, boolean available) {
        MenuItem item = new MenuItem();
        item.setRestaurant(restaurant);
        item.setName(name);
        item.setCategory("Mains");
        item.setPrice(price);
        item.setAvailable(available);
        item.setIngredients(List.of("Fresh ingredient"));
        return menuItemRepository.save(item);
    }

    private DeliveryAddress createAddress(UserAccount user, String label, String street, String city, String phone) {
        DeliveryAddress address = new DeliveryAddress();
        address.setUser(user);
        address.setLabel(label);
        address.setStreet(street);
        address.setCity(city);
        address.setPhone(phone);
        return addressRepository.save(address);
    }

    private String loginAndExtractToken(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json("{\"email\":\"%s\",\"password\":\"%s\"}", email, password)))
            .andExpect(status().isOk())
            .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asText();
    }
}
