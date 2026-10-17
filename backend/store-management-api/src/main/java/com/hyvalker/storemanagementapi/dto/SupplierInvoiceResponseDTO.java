package com.hyvalker.storemanagementapi.dto;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hyvalker.storemanagementapi.model.SupplierInvoice;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SupplierInvoiceResponseDTO {
    private Long id;
    private String supplierName;
    private String supplierCnpj;
    private String invoiceNumber;
    private String invoiceSeries;
    private String accessKey;
    private LocalDate issueDate;
    private BigDecimal totalAmount;
    private String fileName;
    private String fileType;
    private String contentType;
    private Long fileSize;
    private String notes;
    private LocalDateTime createdAt;
    @Builder.Default
    private List<InvoiceItemDTO> items = new ArrayList<>();

    private static final ObjectMapper mapper = new ObjectMapper();

    public SupplierInvoiceResponseDTO(SupplierInvoice entity) {
        this.id = entity.getId();
        this.supplierName = entity.getSupplierName();
        this.supplierCnpj = entity.getSupplierCnpj();
        this.invoiceNumber = entity.getInvoiceNumber();
        this.invoiceSeries = entity.getInvoiceSeries();
        this.accessKey = entity.getAccessKey();
        this.issueDate = entity.getIssueDate();
        this.totalAmount = entity.getTotalAmount();
        this.fileName = entity.getFileName();
        this.fileType = entity.getFileType();
        this.contentType = entity.getContentType();
        this.fileSize = entity.getFileSize();
        this.notes = entity.getNotes();
        this.createdAt = entity.getCreatedAt();

        if (entity.getItemsSummary() != null && !entity.getItemsSummary().isBlank()) {
            try {
                this.items = mapper.readValue(entity.getItemsSummary(), new TypeReference<List<InvoiceItemDTO>>() {});
            } catch (Exception e) {
                this.items = new ArrayList<>();
            }
        }
    }
}
