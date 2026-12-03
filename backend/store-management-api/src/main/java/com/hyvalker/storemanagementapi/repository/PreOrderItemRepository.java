package com.hyvalker.storemanagementapi.repository;

import com.hyvalker.storemanagementapi.model.PreOrderItem;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface PreOrderItemRepository extends JpaRepository<PreOrderItem, Long> {

    @EntityGraph(attributePaths = {"preOrder", "product"})
    @Query("SELECT i FROM PreOrderItem i WHERE i.id = :id")
    Optional<PreOrderItem> findByIdWithPreOrder(@Param("id") Long id);
}
