package com.hyvalker.storemanagementapi.dto;

import com.hyvalker.storemanagementapi.model.InboundShipment;
import com.hyvalker.storemanagementapi.model.InboundShipmentStatus;
import com.hyvalker.storemanagementapi.model.Supplier;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class InboundShipmentResponseDTO {

    @Schema(description = "ID único da remessa.", example = "1")
    private Long id;

    @Schema(description = "ID do fornecedor.", example = "1")
    private Long supplierId;

    @Schema(description = "Nome do fornecedor.", example = "AquaImports Distribuidora Ltda")
    private String supplierName;

    @Schema(description = "CNPJ ou CPF do fornecedor.", example = "12.345.678/0001-90")
    private String supplierDocument;

    @Schema(description = "Data da remessa.", example = "2026-11-29")
    private LocalDate shipmentDate;

    @Schema(description = "Valor total dos produtos (soma de custo base * quantidade).", example = "1000.00")
    private BigDecimal productsTotal;

    @Schema(description = "Valor do frete.", example = "150.00")
    private BigDecimal freightCost;

    @Schema(description = "Outros custos extras (isopor, taxas, oxigênio).", example = "50.00")
    private BigDecimal otherCosts;

    @Schema(description = "Valor total da remessa (produtos + frete + outros custos).", example = "1200.00")
    private BigDecimal totalAmount;

    @Schema(description = "Status da remessa (PENDING ou COMPLETED).", example = "PENDING")
    private InboundShipmentStatus status;

    @Schema(description = "Observações da remessa.")
    private String notes;

    @Schema(description = "Itens da remessa.")
    private List<InboundShipmentItemResponseDTO> items;

    @Schema(description = "Data e hora de criação da remessa.")
    private LocalDateTime createdAt;

    @Schema(description = "Data e hora de conclusão/efetivação da remessa no estoque.")
    private LocalDateTime completedAt;

    public InboundShipmentResponseDTO(InboundShipment shipment) {
        this.id = shipment.getId();
        Supplier supplier = shipment.getSupplier();
        if (supplier != null) {
            this.supplierId = supplier.getId();
            this.supplierName = supplier.getName();
            this.supplierDocument = supplier.getDocument();
        }
        this.shipmentDate = shipment.getShipmentDate();
        this.productsTotal = shipment.getProductsTotal();
        this.freightCost = shipment.getFreightCost();
        this.otherCosts = shipment.getOtherCosts();
        this.totalAmount = shipment.getTotalAmount();
        this.status = shipment.getStatus();
        this.notes = shipment.getNotes();
        this.items = shipment.getItems() != null
                ? shipment.getItems().stream().map(InboundShipmentItemResponseDTO::new).toList()
                : List.of();
        this.createdAt = shipment.getCreatedAt();
        this.completedAt = shipment.getCompletedAt();
    }
}
