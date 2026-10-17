package com.hyvalker.storemanagementapi.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ParsedInvoiceDTO {
    private String supplierName;
    private String supplierCnpj;
    private String invoiceNumber;
    private String invoiceSeries;
    private String accessKey;
    private LocalDate issueDate;
    private BigDecimal totalAmount;
    private String fileType; // "PDF" ou "XML"
    private String fileName;
    @Builder.Default
    private List<InvoiceItemDTO> items = new ArrayList<>();
}
