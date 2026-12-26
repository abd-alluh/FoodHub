package com.food.hub.address;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface DeliveryAddressRepository extends JpaRepository<DeliveryAddress, Long> {

    List<DeliveryAddress> findByUser_IdOrderByCreatedAtDescIdDesc(Long userId);
}
