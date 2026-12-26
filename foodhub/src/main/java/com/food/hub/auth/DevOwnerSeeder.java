package com.food.hub.auth;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.food.hub.Restaurant;
import com.food.hub.RestaurantRepository;

@Component
@ConditionalOnProperty(name = "app.dev-seed.enabled", havingValue = "true")
public class DevOwnerSeeder implements ApplicationRunner {

    private final UserAccountRepository userRepository;
    private final RestaurantRepository restaurantRepository;
    private final PasswordEncoder passwordEncoder;
    private final String devOwnerPassword;

    public DevOwnerSeeder(
        UserAccountRepository userRepository,
        RestaurantRepository restaurantRepository,
        PasswordEncoder passwordEncoder,
        @Value("${app.dev-seed.owner-password:OwnerDev123!}") String devOwnerPassword
    ) {
        this.userRepository = userRepository;
        this.restaurantRepository = restaurantRepository;
        this.passwordEncoder = passwordEncoder;
        this.devOwnerPassword = devOwnerPassword;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        List<Restaurant> restaurants = restaurantRepository.findAll();
        seedOwnerForRestaurant(restaurants, "Napoli Brick Oven", "Napoli Owner", "owner.napoli@foodhub.local");
        seedOwnerForRestaurant(restaurants, "Cedar & Smoke", "Cedar Owner", "owner.cedar@foodhub.local");
    }

    private void seedOwnerForRestaurant(
        List<Restaurant> restaurants,
        String restaurantName,
        String ownerFullName,
        String ownerEmail
    ) {
        Restaurant restaurant = restaurants.stream()
            .filter(r -> restaurantName.equals(r.getName()))
            .findFirst()
            .orElse(null);
        if (restaurant == null) {
            return;
        }

        UserAccount owner = userRepository.findByEmailIgnoreCase(ownerEmail)
            .orElseGet(() -> {
                UserAccount created = new UserAccount();
                created.setFullName(ownerFullName);
                created.setEmail(ownerEmail);
                created.setPasswordHash(passwordEncoder.encode(devOwnerPassword));
                created.setRole(UserRole.OWNER);
                return userRepository.save(created);
            });

        if (restaurant.getOwner() == null) {
            restaurant.setOwner(owner);
            restaurantRepository.save(restaurant);
        }
    }
}
