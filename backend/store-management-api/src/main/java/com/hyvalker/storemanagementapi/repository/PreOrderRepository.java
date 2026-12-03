package com.hyvalker.storemanagementapi.repository;

import com.hyvalker.storemanagementapi.model.PreOrder;
import com.hyvalker.storemanagementapi.model.PreOrderStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PreOrderRepository extends JpaRepository<PreOrder, Long> {

    @EntityGraph(attributePaths = {"supplier", "items", "items.product"})
    @Query("SELECT p FROM PreOrder p ORDER BY p.createdAt DESC, p.id DESC")
    List<PreOrder> findAllWithDetails();

    @EntityGraph(attributePaths = {"supplier", "items", "items.product"})
    @Query("SELECT p FROM PreOrder p WHERE p.status = :status ORDER BY p.expectedArrivalDate ASC NULLS LAST, p.createdAt DESC, p.id DESC")
    List<PreOrder> findByStatusWithDetails(@Param("status") PreOrderStatus status);

    @EntityGraph(attributePaths = {"supplier", "items", "items.product"})
    @Query("SELECT p FROM PreOrder p WHERE p.supplier.id = :supplierId ORDER BY p.createdAt DESC, p.id DESC")
    List<PreOrder> findBySupplierIdWithDetails(@Param("supplierId") Long supplierId);

    @EntityGraph(attributePaths = {"supplier", "items", "items.product"})
    @Query("SELECT p FROM PreOrder p WHERE p.status = :status AND p.supplier.id = :supplierId ORDER BY p.createdAt DESC, p.id DESC")
    List<PreOrder> findByStatusAndSupplierIdWithDetails(
            @Param("status") PreOrderStatus status,
            @Param("supplierId") Long supplierId
    );

    @EntityGraph(attributePaths = {"supplier", "items", "items.product"})
    @Query("SELECT p FROM PreOrder p WHERE p.id = :id")
    Optional<PreOrder> findByIdWithDetails(@Param("id") Long id);
}
