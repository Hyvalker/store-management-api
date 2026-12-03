package com.hyvalker.storemanagementapi.dto;

import com.hyvalker.storemanagementapi.model.PreOrder;
import com.hyvalker.storemanagementapi.model.PreOrderStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Schema(description = "Dados completos de um Pedido (Pré-Remessa) com rateio e itens.")
public class PreOrderResponseDTO {

    private Long id;
    private String title;
    private Long supplierId;
    private String supplierName;
    private String supplierDocument;
    private LocalDate expectedArrivalDate;
    private BigDecimal productsTotal;
    private BigDecimal freightCost;
    private BigDecimal otherCosts;
    private BigDecimal totalAmount;
    private PreOrderStatus status;
    private Long convertedShipmentId;
    private String notes;
    private LocalDateTime createdAt;
    private LocalDateTime convertedAt;
    private List<PreOrderItemResponseDTO> items;

    public PreOrderResponseDTO(PreOrder preOrder) {
        this.id = preOrder.getId();
        this.title = preOrder.getTitle();
        if (preOrder.getSupplier() != null) {
            this.supplierId = preOrder.getSupplier().getId();
            this.supplierName = preOrder.getSupplier().getName();
            this.supplierDocument = preOrder.getSupplier().getDocument();
        }
        this.expectedArrivalDate = preOrder.getExpectedArrivalDate();
        this.productsTotal = preOrder.getProductsTotal();
        this.freightCost = preOrder.getFreightCost();
        this.otherCosts = preOrder.getOtherCosts();
        this.totalAmount = preOrder.getTotalAmount();
        this.status = preOrder.getStatus();
        this.convertedShipmentId = preOrder.getConvertedShipmentId();
        this.notes = preOrder.getNotes();
        this.createdAt = preOrder.getCreatedAt();
        this.convertedAt = preOrder.getConvertedAt();
        this.items = preOrder.getItems() != null
                ? preOrder.getItems().stream().map(PreOrderItemResponseDTO::new).toList()
                : List.of();
    }
}
