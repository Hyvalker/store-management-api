package com.hyvalker.storemanagementapi.repository;

import com.hyvalker.storemanagementapi.model.PreOrderItemImage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PreOrderItemImageRepository extends JpaRepository<PreOrderItemImage, Long> {
}
