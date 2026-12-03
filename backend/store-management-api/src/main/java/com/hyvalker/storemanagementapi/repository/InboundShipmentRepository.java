package com.hyvalker.storemanagementapi.repository;

import com.hyvalker.storemanagementapi.model.InboundShipment;
import com.hyvalker.storemanagementapi.model.InboundShipmentStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface InboundShipmentRepository extends JpaRepository<InboundShipment, Long> {

    @EntityGraph(attributePaths = {"supplier", "items", "items.product"})
    @Query("SELECT s FROM InboundShipment s ORDER BY s.shipmentDate DESC, s.id DESC")
    List<InboundShipment> findAllWithDetails();

    @EntityGraph(attributePaths = {"supplier", "items", "items.product"})
    @Query("SELECT s FROM InboundShipment s WHERE s.status = :status ORDER BY s.shipmentDate DESC, s.id DESC")
    List<InboundShipment> findByStatusWithDetails(@Param("status") InboundShipmentStatus status);

    @EntityGraph(attributePaths = {"supplier", "items", "items.product"})
    @Query("SELECT s FROM InboundShipment s WHERE s.supplier.id = :supplierId ORDER BY s.shipmentDate DESC, s.id DESC")
    List<InboundShipment> findBySupplierIdWithDetails(@Param("supplierId") Long supplierId);

    @EntityGraph(attributePaths = {"supplier", "items", "items.product"})
    @Query("SELECT s FROM InboundShipment s WHERE s.status = :status AND s.supplier.id = :supplierId ORDER BY s.shipmentDate DESC, s.id DESC")
    List<InboundShipment> findByStatusAndSupplierIdWithDetails(
            @Param("status") InboundShipmentStatus status,
            @Param("supplierId") Long supplierId
    );

    @EntityGraph(attributePaths = {"supplier", "items", "items.product"})
    @Query("SELECT s FROM InboundShipment s WHERE s.id = :id")
    Optional<InboundShipment> findByIdWithDetails(@Param("id") Long id);
}
