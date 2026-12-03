package com.hyvalker.storemanagementapi.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/**
 * DTO com o resultado da extração e parse automático de nota fiscal (XML/DANFE PDF).
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Dados extraídos automaticamente de um arquivo de nota fiscal de fornecedor.")
public class ParsedInvoiceDTO {

    @Schema(description = "Razão social ou nome fantasia do fornecedor.", example = "AquaImports Distribuidora Ltda")
    private String supplierName;

    @Schema(description = "CNPJ do fornecedor emitente.", example = "12.345.678/0001-90")
    private String supplierCnpj;

    @Schema(description = "Número da nota fiscal (nNF).", example = "12345")
    private String invoiceNumber;

    @Schema(description = "Série da nota fiscal.", example = "1")
    private String invoiceSeries;

    @Schema(description = "Chave de acesso com 44 dígitos da NF-e.", example = "35230912345678000190550010000123451000123456")
    private String accessKey;

    @Schema(description = "Data de emissão da nota fiscal.", example = "2026-03-25")
    private LocalDate issueDate;

    @Schema(description = "Valor total da nota fiscal (vNF).", example = "1580.40")
    private BigDecimal totalAmount;

    @Schema(description = "Formato detectado do arquivo (XML ou PDF).", example = "XML")
    private String fileType;

    @Schema(description = "Nome original do arquivo submetido.", example = "nfe_12345_fornecedor.xml")
    private String fileName;

    @Builder.Default
    @Schema(description = "Lista de produtos ou itens identificados e extraídos da nota fiscal.")
    private List<InvoiceItemDTO> items = new ArrayList<>();
}
