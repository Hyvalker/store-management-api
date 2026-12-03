package com.hyvalker.storemanagementapi.repository;

import com.hyvalker.storemanagementapi.model.SupplierInvoice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface SupplierInvoiceRepository extends JpaRepository<SupplierInvoice, Long> {

    @Query("SELECT new com.hyvalker.storemanagementapi.model.SupplierInvoice(" +
           "i.id, i.supplierName, i.supplierCnpj, i.invoiceNumber, i.invoiceSeries, i.accessKey, " +
           "i.issueDate, i.totalAmount, i.fileName, i.fileType, i.contentType, i.fileSize, " +
           "i.itemsSummary, i.notes, i.createdAt) " +
           "FROM SupplierInvoice i ORDER BY i.issueDate DESC, i.createdAt DESC")
    List<SupplierInvoice> findAllByOrderByIssueDateDescCreatedAtDesc();

    @Query("SELECT new com.hyvalker.storemanagementapi.model.SupplierInvoice(" +
           "i.id, i.supplierName, i.supplierCnpj, i.invoiceNumber, i.invoiceSeries, i.accessKey, " +
           "i.issueDate, i.totalAmount, i.fileName, i.fileType, i.contentType, i.fileSize, " +
           "i.itemsSummary, i.notes, i.createdAt) " +
           "FROM SupplierInvoice i WHERE " +
           "(:query IS NULL OR :query = '' OR " +
           " LOWER(i.supplierName) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           " LOWER(i.supplierCnpj) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           " LOWER(i.invoiceNumber) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           " LOWER(i.accessKey) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           " LOWER(i.notes) LIKE LOWER(CONCAT('%', :query, '%'))) AND " +
           "(:startDate IS NULL OR i.issueDate >= :startDate) AND " +
           "(:endDate IS NULL OR i.issueDate <= :endDate) " +
           "ORDER BY i.issueDate DESC, i.createdAt DESC")
    List<SupplierInvoice> searchInvoices(
            @Param("query") String query,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );
}
