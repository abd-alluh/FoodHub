package com.food.hub.address;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.food.hub.ResourceNotFoundException;
import com.food.hub.auth.InvalidCredentialsException;
import com.food.hub.auth.JwtService;
import com.food.hub.auth.UserAccount;
import com.food.hub.auth.UserAccountRepository;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/addresses")
public class AddressController {

    private final DeliveryAddressRepository addressRepository;
    private final UserAccountRepository userRepository;

    public AddressController(
        DeliveryAddressRepository addressRepository,
        UserAccountRepository userRepository
    ) {
        this.addressRepository = addressRepository;
        this.userRepository = userRepository;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<AddressResponse> listAddresses(@AuthenticationPrincipal Jwt jwt) {
        Long userId = JwtService.extractUserId(jwt);
        return addressRepository.findByUser_IdOrderByCreatedAtDescIdDesc(userId)
            .stream()
            .map(AddressResponse::from)
            .toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public AddressResponse createAddress(
        @Valid @RequestBody CreateAddressRequest request,
        @AuthenticationPrincipal Jwt jwt
    ) {
        Long userId = JwtService.extractUserId(jwt);
        UserAccount user = userRepository.findById(userId)
            .orElseThrow(InvalidCredentialsException::new);

        DeliveryAddress address = new DeliveryAddress();
        address.setUser(user);
        address.setLabel(request.label().trim());
        address.setStreet(request.street().trim());
        address.setCity(request.city().trim());
        address.setPhone(request.phone().trim());
        address.setNotes(request.notes() == null || request.notes().isBlank() ? null : request.notes().trim());

        return AddressResponse.from(addressRepository.save(address));
    }

    @DeleteMapping("/{addressId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void deleteAddress(
        @PathVariable Long addressId,
        @AuthenticationPrincipal Jwt jwt
    ) {
        Long userId = JwtService.extractUserId(jwt);
        DeliveryAddress address = addressRepository.findById(addressId)
            .orElseThrow(() -> new ResourceNotFoundException("Address " + addressId + " was not found."));

        if (!address.getUser().getId().equals(userId)) {
            throw new AccessDeniedException("You do not own address " + addressId + ".");
        }

        addressRepository.delete(address);
    }
}
