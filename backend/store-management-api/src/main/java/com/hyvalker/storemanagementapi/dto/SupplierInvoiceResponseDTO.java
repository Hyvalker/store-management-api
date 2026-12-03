package com.hyvalker.storemanagementapi.dto;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hyvalker.storemanagementapi.model.SupplierInvoice;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * DTO para retorno de informações cadastrais e resumo de nota fiscal de fornecedor armazenada.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Dados cadastrais e metadados de uma nota fiscal de fornecedor armazenada.")
public class SupplierInvoiceResponseDTO {

    @Schema(description = "Identificador único do registro da nota fiscal no sistema.", example = "10")
    private Long id;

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

    @Schema(description = "Valor total da nota fiscal.", example = "1580.40")
    private BigDecimal totalAmount;

    @Schema(description = "Nome do arquivo físico salvo no repositório seguro.", example = "nfe_12345_fornecedor.xml")
    private String fileName;

    @Schema(description = "Tipo do arquivo armazenado (XML ou PDF).", example = "XML")
    private String fileType;

    @Schema(description = "MIME Type do arquivo original.", example = "application/xml")
    private String contentType;

    @Schema(description = "Tamanho do arquivo em bytes.", example = "45120")
    private Long fileSize;

    @Schema(description = "Observações internas ou anotações sobre a compra.", example = "Lote de rações e testes importados com validade estendida.")
    private String notes;

    @Schema(description = "Data e hora de arquivamento no sistema.", example = "2026-03-25T14:10:00")
    private LocalDateTime createdAt;

    @Builder.Default
    @Schema(description = "Lista resumida de itens da nota fiscal.")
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
