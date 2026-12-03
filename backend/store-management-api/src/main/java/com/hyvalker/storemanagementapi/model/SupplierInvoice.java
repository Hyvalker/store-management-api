package com.hyvalker.storemanagementapi.model;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Entidade para armazenamento e consulta de notas fiscais de entrada de mercadorias.
 * Permite arquivar PDFs (DANFE) e XMLs da NF-e para atendimento a fiscalizações tributárias e ambientais (IBAMA).
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "supplier_invoices", indexes = {
        @Index(name = "idx_supplier_invoices_date", columnList = "issue_date"),
        @Index(name = "idx_supplier_invoices_supplier", columnList = "supplier_name"),
        @Index(name = "idx_supplier_invoices_access_key", columnList = "access_key")
})
public class SupplierInvoice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "supplier_name", nullable = false, length = 255)
    private String supplierName;

    @Column(name = "supplier_cnpj", length = 30)
    private String supplierCnpj;

    @Column(name = "invoice_number", length = 50)
    private String invoiceNumber;

    @Column(name = "invoice_series", length = 20)
    private String invoiceSeries;

    @Column(name = "access_key", length = 60)
    private String accessKey;

    @Column(name = "issue_date")
    private LocalDate issueDate;

    @Column(name = "total_amount", precision = 12, scale = 2)
    private BigDecimal totalAmount;

    @Column(name = "file_name", length = 255, nullable = false)
    private String fileName;

    @Column(name = "file_type", length = 50, nullable = false)
    private String fileType; // "PDF" ou "XML"

    @Column(name = "content_type", length = 100, nullable = false)
    private String contentType;

    @Column(name = "file_size")
    private Long fileSize;

    @Basic(fetch = FetchType.LAZY)
    @JdbcTypeCode(SqlTypes.VARBINARY)
    @Column(name = "file_data", nullable = false)
    private byte[] fileData;

    @Column(name = "items_summary", columnDefinition = "TEXT")
    private String itemsSummary; // JSON dos produtos/itens contidos na nota

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public SupplierInvoice(
            Long id,
            String supplierName,
            String supplierCnpj,
            String invoiceNumber,
            String invoiceSeries,
            String accessKey,
            LocalDate issueDate,
            BigDecimal totalAmount,
            String fileName,
            String fileType,
            String contentType,
            Long fileSize,
            String itemsSummary,
            String notes,
            LocalDateTime createdAt
    ) {
        this.id = id;
        this.supplierName = supplierName;
        this.supplierCnpj = supplierCnpj;
        this.invoiceNumber = invoiceNumber;
        this.invoiceSeries = invoiceSeries;
        this.accessKey = accessKey;
        this.issueDate = issueDate;
        this.totalAmount = totalAmount;
        this.fileName = fileName;
        this.fileType = fileType;
        this.contentType = contentType;
        this.fileSize = fileSize;
        this.itemsSummary = itemsSummary;
        this.notes = notes;
        this.createdAt = createdAt;
    }

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
    }
}
