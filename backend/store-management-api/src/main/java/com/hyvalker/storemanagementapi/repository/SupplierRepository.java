package com.hyvalker.storemanagementapi.repository;

import com.hyvalker.storemanagementapi.model.Supplier;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SupplierRepository extends JpaRepository<Supplier, Long> {

    List<Supplier> findByActiveTrueOrderByNameAsc();

    List<Supplier> findAllByOrderByNameAsc();

    boolean existsByDocumentAndActiveTrue(String document);

    boolean existsByDocumentAndIdNotAndActiveTrue(String document, Long id);
}
