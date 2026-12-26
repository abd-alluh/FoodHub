package com.food.hub.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = "app.jwt.secret=test-only-jwt-signing-secret-must-be-at-least-32-bytes")
class OrderAndCheckoutTests {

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
    void customerCanManageAddressesPlaceCodOrderAndPreservePriceSnapshot() throws Exception {
        UserAccount customer = createUser("Order Customer", "ord-cust-" + UUID.randomUUID() + "@example.com", "Pass123456!", UserRole.CUSTOMER);
        Restaurant restaurant = createRestaurant("Snapshot Bistro", true, new BigDecimal("18.50"), null);
        MenuItem burger = createMenuItem(restaurant, "Smoky Burger", new BigDecimal("95.00"), true);
        MenuItem fries = createMenuItem(restaurant, "Truffle Fries", new BigDecimal("42.50"), true);
        List<Long> createdOrderIds = new ArrayList<>();

        try {
            String token = loginAndExtractToken(customer.getEmail(), "Pass123456!");

            MvcResult addressResult = mockMvc.perform(post("/api/addresses")
                    .header("Authorization", "Bearer " + token)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                        {
                          "label": "Home",
                          "street": "14 Nile Corniche, Apt 5",
                          "city": "Cairo",
                          "phone": "+201001234567",
                          "notes": "Call at gate"
                        }
                        """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.label").value("Home"))
                .andExpect(jsonPath("$.city").value("Cairo"))
                .andReturn();

            long addressId = objectMapper.readTree(addressResult.getResponse().getContentAsString()).get("id").asLong();

            mockMvc.perform(get("/api/addresses")
                    .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(addressId))
                .andExpect(jsonPath("$[0].phone").value("+201001234567"));

            // Send tampered subtotal/total fields to prove server ignores client-supplied totals (BR-04).
            MvcResult order1Result = mockMvc.perform(post("/api/orders")
                    .header("Authorization", "Bearer " + token)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(json("""
                        {
                          "restaurantId": %d,
                          "addressId": %d,
                          "paymentMethod": "CASH",
                          "subtotal": 1.00,
                          "total": 1.00,
                          "items": [
                            {"menuItemId": %d, "quantity": 2},
                            {"menuItemId": %d, "quantity": 1}
                          ]
                        }
                        """, restaurant.getId(), addressId, burger.getId(), fries.getId())))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PLACED"))
                .andExpect(jsonPath("$.paymentMethod").value("CASH"))
                .andExpect(jsonPath("$.restaurantName").value("Snapshot Bistro"))
                .andExpect(jsonPath("$.subtotal").value(232.50))
                .andExpect(jsonPath("$.deliveryFee").value(18.50))
                .andExpect(jsonPath("$.total").value(251.00))
                .andExpect(jsonPath("$.phone").value("+201001234567"))
                .andExpect(jsonPath("$.deliveryNotes").value("Call at gate"))
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.items[0].mealName").value("Smoky Burger"))
                .andExpect(jsonPath("$.items[0].unitPrice").value(95.00))
                .andExpect(jsonPath("$.items[0].quantity").value(2))
                .andExpect(jsonPath("$.items[0].lineTotal").value(190.00))
                .andExpect(jsonPath("$.items[1].mealName").value("Truffle Fries"))
                .andExpect(jsonPath("$.items[1].unitPrice").value(42.50))
                .andExpect(jsonPath("$.items[1].lineTotal").value(42.50))
                .andReturn();

            long order1Id = objectMapper.readTree(order1Result.getResponse().getContentAsString()).get("id").asLong();
            createdOrderIds.add(order1Id);

            // Mutate live menu price and restaurant fee; order receipt must keep historical snapshots (BR-06).
            burger.setPrice(new BigDecimal("250.00"));
            menuItemRepository.save(burger);
            restaurant.setDeliveryFee(new BigDecimal("99.00"));
            restaurantRepository.save(restaurant);

            // Delete saved address; order receipt must still keep delivery address snapshot.
            mockMvc.perform(delete("/api/addresses/{id}", addressId)
                    .header("Authorization", "Bearer " + token))
                .andExpect(status().isNoContent());

            mockMvc.perform(get("/api/orders/{id}", order1Id)
                    .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.subtotal").value(232.50))
                .andExpect(jsonPath("$.deliveryFee").value(18.50))
                .andExpect(jsonPath("$.total").value(251.00))
                .andExpect(jsonPath("$.deliveryAddress").value("Home — 14 Nile Corniche, Apt 5, Cairo"))
                .andExpect(jsonPath("$.items[0].unitPrice").value(95.00));

            // Create a second address + order and confirm GET /api/orders returns newest-first.
            DeliveryAddress secondAddress = createAddress(customer, "Work", "88 Tahrir St", "Cairo", "+201009998877");
            MvcResult order2Result = mockMvc.perform(post("/api/orders")
                    .header("Authorization", "Bearer " + token)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(json("""
                        {
                          "restaurantId": %d,
                          "addressId": %d,
                          "paymentMethod": "CASH",
                          "items": [
                            {"menuItemId": %d, "quantity": 1}
                          ]
                        }
                        """, restaurant.getId(), secondAddress.getId(), fries.getId())))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.total").value(141.50))
                .andReturn();

            long order2Id = objectMapper.readTree(order2Result.getResponse().getContentAsString()).get("id").asLong();
            createdOrderIds.add(order2Id);

            MvcResult listResult = mockMvc.perform(get("/api/orders")
                    .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andReturn();

            JsonNode list = objectMapper.readTree(listResult.getResponse().getContentAsString());
            assertThat(list.get(0).get("id").asLong()).isEqualTo(order2Id);
            assertThat(list.get(1).get("id").asLong()).isEqualTo(order1Id);
        } finally {
            createdOrderIds.forEach(orderRepository::deleteById);
            addressRepository.findByUser_IdOrderByCreatedAtDescIdDesc(customer.getId()).forEach(addressRepository::delete);
            menuItemRepository.deleteById(burger.getId());
            menuItemRepository.deleteById(fries.getId());
            restaurantRepository.deleteById(restaurant.getId());
            userRepository.deleteById(customer.getId());
        }
    }

    @Test
    void orderAndAddressEndpointsEnforceAuthRoleAndOwnership() throws Exception {
        UserAccount customerA = createUser("Cust A", "custa-" + UUID.randomUUID() + "@example.com", "Pass123456!", UserRole.CUSTOMER);
        UserAccount customerB = createUser("Cust B", "custb-" + UUID.randomUUID() + "@example.com", "Pass123456!", UserRole.CUSTOMER);
        UserAccount owner = createUser("Owner User", "owner-" + UUID.randomUUID() + "@example.com", "Pass123456!", UserRole.OWNER);
        Restaurant restaurant = createRestaurant("Ownership Kitchen", true, new BigDecimal("15.00"), owner);
        MenuItem meal = createMenuItem(restaurant, "Grilled Chicken", new BigDecimal("120.00"), true);
        DeliveryAddress addressA = createAddress(customerA, "Home", "10 Zamalek St", "Cairo", "+201111111111");
        DeliveryAddress addressB = createAddress(customerB, "Home", "20 Maadi St", "Cairo", "+201222222222");
        Long orderAId = null;

        try {
            // Unauthenticated -> 401
            mockMvc.perform(get("/api/addresses"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));

            mockMvc.perform(get("/api/orders"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));

            mockMvc.perform(post("/api/orders")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(json(
                        "{\"restaurantId\":%d,\"addressId\":%d,\"paymentMethod\":\"CASH\",\"items\":[{\"menuItemId\":%d,\"quantity\":1}]}",
                        restaurant.getId(), addressA.getId(), meal.getId())))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));

            String tokenA = loginAndExtractToken(customerA.getEmail(), "Pass123456!");
            String tokenB = loginAndExtractToken(customerB.getEmail(), "Pass123456!");
            String ownerToken = loginAndExtractToken(owner.getEmail(), "Pass123456!");

            // OWNER attempting customer endpoints -> 403
            mockMvc.perform(get("/api/addresses").header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));

            mockMvc.perform(get("/api/orders").header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));

            mockMvc.perform(post("/api/orders")
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(json(
                        "{\"restaurantId\":%d,\"addressId\":%d,\"paymentMethod\":\"CASH\",\"items\":[{\"menuItemId\":%d,\"quantity\":1}]}",
                        restaurant.getId(), addressA.getId(), meal.getId())))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));

            // Customer A places an order
            MvcResult created = mockMvc.perform(post("/api/orders")
                    .header("Authorization", "Bearer " + tokenA)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(json(
                        "{\"restaurantId\":%d,\"addressId\":%d,\"paymentMethod\":\"CASH\",\"items\":[{\"menuItemId\":%d,\"quantity\":1}]}",
                        restaurant.getId(), addressA.getId(), meal.getId())))
                .andExpect(status().isCreated())
                .andReturn();
            orderAId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

            // Customer B cannot view Customer A's order (BR-09)
            mockMvc.perform(get("/api/orders/{id}", orderAId)
                    .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));

            // Customer B cannot place order using Customer A's address
            mockMvc.perform(post("/api/orders")
                    .header("Authorization", "Bearer " + tokenB)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(json(
                        "{\"restaurantId\":%d,\"addressId\":%d,\"paymentMethod\":\"CASH\",\"items\":[{\"menuItemId\":%d,\"quantity\":1}]}",
                        restaurant.getId(), addressA.getId(), meal.getId())))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));

            // Customer B cannot delete Customer A's address
            mockMvc.perform(delete("/api/addresses/{id}", addressA.getId())
                    .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));

            // Customer B's order list remains empty
            mockMvc.perform(get("/api/orders")
                    .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));

            assertThat(addressRepository.findById(addressB.getId())).isPresent();
        } finally {
            if (orderAId != null) {
                orderRepository.deleteById(orderAId);
            }
            addressRepository.deleteById(addressA.getId());
            addressRepository.deleteById(addressB.getId());
            menuItemRepository.deleteById(meal.getId());
            restaurantRepository.deleteById(restaurant.getId());
            userRepository.deleteById(customerA.getId());
            userRepository.deleteById(customerB.getId());
            userRepository.deleteById(owner.getId());
        }
    }

    @Test
    void checkoutRejectsClosedRestaurantUnavailableMealMixedRestaurantsAndInvalidPayloads() throws Exception {
        UserAccount customer = createUser("Rules Customer", "rules-" + UUID.randomUUID() + "@example.com", "Pass123456!", UserRole.CUSTOMER);
        Restaurant openRestaurant = createRestaurant("Open Kitchen", true, new BigDecimal("20.00"), null);
        Restaurant closedRestaurant = createRestaurant("Closed Kitchen", false, new BigDecimal("20.00"), null);
        MenuItem openMeal = createMenuItem(openRestaurant, "Available Pasta", new BigDecimal("80.00"), true);
        MenuItem unavailableMeal = createMenuItem(openRestaurant, "Sold Out Risotto", new BigDecimal("110.00"), false);
        MenuItem closedRestaurantMeal = createMenuItem(closedRestaurant, "Closed Pizza", new BigDecimal("90.00"), true);
        DeliveryAddress address = createAddress(customer, "Home", "5 Dokki St", "Giza", "+201555555555");

        try {
            String token = loginAndExtractToken(customer.getEmail(), "Pass123456!");

            // Closed restaurant -> 409 RESTAURANT_CLOSED (BR-05)
            mockMvc.perform(post("/api/orders")
                    .header("Authorization", "Bearer " + token)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(json(
                        "{\"restaurantId\":%d,\"addressId\":%d,\"paymentMethod\":\"CASH\",\"items\":[{\"menuItemId\":%d,\"quantity\":1}]}",
                        closedRestaurant.getId(), address.getId(), closedRestaurantMeal.getId())))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("RESTAURANT_CLOSED"));

            // Unavailable meal -> 409 ITEM_UNAVAILABLE (BR-05)
            mockMvc.perform(post("/api/orders")
                    .header("Authorization", "Bearer " + token)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(json(
                        "{\"restaurantId\":%d,\"addressId\":%d,\"paymentMethod\":\"CASH\",\"items\":[{\"menuItemId\":%d,\"quantity\":1}]}",
                        openRestaurant.getId(), address.getId(), unavailableMeal.getId())))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ITEM_UNAVAILABLE"));

            // Mixed restaurants -> 400 BAD_REQUEST (BR-01)
            mockMvc.perform(post("/api/orders")
                    .header("Authorization", "Bearer " + token)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(json(
                        "{\"restaurantId\":%d,\"addressId\":%d,\"paymentMethod\":\"CASH\",\"items\":[{\"menuItemId\":%d,\"quantity\":1},{\"menuItemId\":%d,\"quantity\":1}]}",
                        openRestaurant.getId(), address.getId(), openMeal.getId(), closedRestaurantMeal.getId())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("BAD_REQUEST"));

            // Duplicate menu item -> 400 BAD_REQUEST
            mockMvc.perform(post("/api/orders")
                    .header("Authorization", "Bearer " + token)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(json(
                        "{\"restaurantId\":%d,\"addressId\":%d,\"paymentMethod\":\"CASH\",\"items\":[{\"menuItemId\":%d,\"quantity\":1},{\"menuItemId\":%d,\"quantity\":2}]}",
                        openRestaurant.getId(), address.getId(), openMeal.getId(), openMeal.getId())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("BAD_REQUEST"));

            // Quantity 0 -> 400 VALIDATION_ERROR (BR-02)
            mockMvc.perform(post("/api/orders")
                    .header("Authorization", "Bearer " + token)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(json(
                        "{\"restaurantId\":%d,\"addressId\":%d,\"paymentMethod\":\"CASH\",\"items\":[{\"menuItemId\":%d,\"quantity\":0}]}",
                        openRestaurant.getId(), address.getId(), openMeal.getId())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));

            // Quantity 21 -> 400 VALIDATION_ERROR (BR-02)
            mockMvc.perform(post("/api/orders")
                    .header("Authorization", "Bearer " + token)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(json(
                        "{\"restaurantId\":%d,\"addressId\":%d,\"paymentMethod\":\"CASH\",\"items\":[{\"menuItemId\":%d,\"quantity\":21}]}",
                        openRestaurant.getId(), address.getId(), openMeal.getId())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));

            // Non-CASH payment method -> 400 INVALID_REQUEST_BODY
            mockMvc.perform(post("/api/orders")
                    .header("Authorization", "Bearer " + token)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(json(
                        "{\"restaurantId\":%d,\"addressId\":%d,\"paymentMethod\":\"CARD\",\"items\":[{\"menuItemId\":%d,\"quantity\":1}]}",
                        openRestaurant.getId(), address.getId(), openMeal.getId())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_REQUEST_BODY"));

            // Ensure zero orders were persisted from all rejected requests
            assertThat(orderRepository.findByCustomer_IdOrderByCreatedAtDescIdDesc(customer.getId())).isEmpty();
        } finally {
            orderRepository.findByCustomer_IdOrderByCreatedAtDescIdDesc(customer.getId()).forEach(orderRepository::delete);
            addressRepository.deleteById(address.getId());
            menuItemRepository.deleteById(openMeal.getId());
            menuItemRepository.deleteById(unavailableMeal.getId());
            menuItemRepository.deleteById(closedRestaurantMeal.getId());
            restaurantRepository.deleteById(openRestaurant.getId());
            restaurantRepository.deleteById(closedRestaurant.getId());
            userRepository.deleteById(customer.getId());
        }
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
        restaurant.setCuisine("Bistro");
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
