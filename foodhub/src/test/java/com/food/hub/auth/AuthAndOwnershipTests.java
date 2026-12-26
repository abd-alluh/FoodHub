package com.food.hub.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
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

import com.food.hub.Restaurant;
import com.food.hub.RestaurantRepository;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = "app.jwt.secret=test-only-jwt-signing-secret-must-be-at-least-32-bytes")
class AuthAndOwnershipTests {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private ObjectMapper objectMapper;

	@Autowired
	private UserAccountRepository userRepository;

	@Autowired
	private RestaurantRepository restaurantRepository;

	@Autowired
	private PasswordEncoder passwordEncoder;

	@Test
	void registerCustomerHashesPasswordRejectsInvalidInputAndDuplicateEmail() throws Exception {
		String email = "customer-" + UUID.randomUUID() + "@example.com";

		mockMvc.perform(post("/api/auth/register")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
					{"fullName":"A","email":"not-an-email","password":"short"}
					"""))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
			.andExpect(jsonPath("$.errors.fullName").exists())
			.andExpect(jsonPath("$.errors.email").exists())
			.andExpect(jsonPath("$.errors.password").exists());

		try {
			MvcResult registerResult = mockMvc.perform(post("/api/auth/register")
					.contentType(MediaType.APPLICATION_JSON)
					.content("""
						{"fullName":"Nour Hassan","email":"%s","password":"StrongPassword123!"}
						""".formatted(email)))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.tokenType").value("Bearer"))
				.andExpect(jsonPath("$.token").isNotEmpty())
				.andExpect(jsonPath("$.user.fullName").value("Nour Hassan"))
				.andExpect(jsonPath("$.user.email").value(email.toLowerCase()))
				.andExpect(jsonPath("$.user.role").value("CUSTOMER"))
				.andReturn();

			JsonNode body = objectMapper.readTree(registerResult.getResponse().getContentAsString());
			String token = body.get("token").asText();

			UserAccount stored = userRepository.findByEmailIgnoreCase(email).orElseThrow();
			assertThat(stored.getPasswordHash()).isNotEqualTo("StrongPassword123!");
			assertThat(passwordEncoder.matches("StrongPassword123!", stored.getPasswordHash())).isTrue();

			mockMvc.perform(post("/api/auth/register")
					.contentType(MediaType.APPLICATION_JSON)
					.content("""
						{"fullName":"Duplicate User","email":"%s","password":"StrongPassword123!"}
						""".formatted(email.toUpperCase())))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("EMAIL_ALREADY_EXISTS"));

			mockMvc.perform(get("/api/auth/me")
					.header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.email").value(email.toLowerCase()))
				.andExpect(jsonPath("$.role").value("CUSTOMER"));
		} finally {
			userRepository.findByEmailIgnoreCase(email).ifPresent(userRepository::delete);
		}
	}

	@Test
	void loginValidatesCredentialsAndReturnsSafe401Errors() throws Exception {
		String email = "login-" + UUID.randomUUID() + "@example.com";
		UserAccount user = new UserAccount();
		user.setFullName("Omar Ali");
		user.setEmail(email);
		user.setPasswordHash(passwordEncoder.encode("SecretPass123!"));
		user.setRole(UserRole.CUSTOMER);
		UserAccount saved = userRepository.save(user);

		try {
			mockMvc.perform(post("/api/auth/login")
					.contentType(MediaType.APPLICATION_JSON)
					.content("""
						{"email":"%s","password":"SecretPass123!"}
						""".formatted(email)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.token").isNotEmpty())
				.andExpect(jsonPath("$.user.email").value(email));

			mockMvc.perform(post("/api/auth/login")
					.contentType(MediaType.APPLICATION_JSON)
					.content("""
						{"email":"%s","password":"WrongPassword!"}
						""".formatted(email)))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"))
				.andExpect(jsonPath("$.detail").value("Invalid email or password."));

			mockMvc.perform(post("/api/auth/login")
					.contentType(MediaType.APPLICATION_JSON)
					.content("""
						{"email":"nobody-%s@example.com","password":"WrongPassword!"}
						""".formatted(UUID.randomUUID())))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"))
				.andExpect(jsonPath("$.detail").value("Invalid email or password."));
		} finally {
			userRepository.deleteById(saved.getId());
		}
	}

	@Test
	void protectedAndOwnerEndpointsEnforce401And403AndRestaurantOwnership() throws Exception {
		UserAccount customer = createUser("Customer User", "cust-" + UUID.randomUUID() + "@example.com", "Pass123456!", UserRole.CUSTOMER);
		UserAccount ownerA = createUser("Owner A", "ownera-" + UUID.randomUUID() + "@example.com", "Pass123456!", UserRole.OWNER);
		UserAccount ownerB = createUser("Owner B", "ownerb-" + UUID.randomUUID() + "@example.com", "Pass123456!", UserRole.OWNER);

		Restaurant restaurantA = createRestaurant("Owner A Kitchen", ownerA);
		Restaurant restaurantB = createRestaurant("Owner B Kitchen", ownerB);

		try {
			mockMvc.perform(get("/api/auth/me"))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("UNAUTHORIZED"));

			mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer not-a-real-jwt"))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("UNAUTHORIZED"));

			mockMvc.perform(get("/api/owner/restaurant"))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("UNAUTHORIZED"));

			String customerToken = loginAndExtractToken(customer.getEmail(), "Pass123456!");
			String ownerAToken = loginAndExtractToken(ownerA.getEmail(), "Pass123456!");

			mockMvc.perform(get("/api/owner/restaurant")
					.header("Authorization", "Bearer " + customerToken))
				.andExpect(status().isForbidden())
				.andExpect(jsonPath("$.code").value("FORBIDDEN"));

			mockMvc.perform(get("/api/owner/restaurant")
					.header("Authorization", "Bearer " + ownerAToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.id").value(restaurantA.getId()))
				.andExpect(jsonPath("$.name").value("Owner A Kitchen"));

			mockMvc.perform(get("/api/owner/restaurants/{id}", restaurantA.getId())
					.header("Authorization", "Bearer " + ownerAToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.id").value(restaurantA.getId()));

			mockMvc.perform(get("/api/owner/restaurants/{id}", restaurantB.getId())
					.header("Authorization", "Bearer " + ownerAToken))
				.andExpect(status().isForbidden())
				.andExpect(jsonPath("$.code").value("FORBIDDEN"));
		} finally {
			restaurantRepository.deleteById(restaurantA.getId());
			restaurantRepository.deleteById(restaurantB.getId());
			userRepository.deleteById(customer.getId());
			userRepository.deleteById(ownerA.getId());
			userRepository.deleteById(ownerB.getId());
		}
	}

	private UserAccount createUser(String name, String email, String rawPassword, UserRole role) {
		UserAccount user = new UserAccount();
		user.setFullName(name);
		user.setEmail(email);
		user.setPasswordHash(passwordEncoder.encode(rawPassword));
		user.setRole(role);
		return userRepository.save(user);
	}

	private Restaurant createRestaurant(String name, UserAccount owner) {
		Restaurant restaurant = new Restaurant();
		restaurant.setName(name);
		restaurant.setCuisine("Grill");
		restaurant.setOpen(true);
		restaurant.setDeliveryFee(new BigDecimal("20.00"));
		restaurant.setOwner(owner);
		return restaurantRepository.save(restaurant);
	}

	private String loginAndExtractToken(String email, String password) throws Exception {
		MvcResult result = mockMvc.perform(post("/api/auth/login")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
					{"email":"%s","password":"%s"}
					""".formatted(email, password)))
			.andExpect(status().isOk())
			.andReturn();
		return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asText();
	}
}
