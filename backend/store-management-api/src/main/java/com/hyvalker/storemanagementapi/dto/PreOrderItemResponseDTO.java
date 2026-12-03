package com.hyvalker.storemanagementapi.dto;

import com.hyvalker.storemanagementapi.model.PreOrderItem;
import com.hyvalker.storemanagementapi.model.Product;
import com.hyvalker.storemanagementapi.model.SubCategory;
import com.hyvalker.storemanagementapi.model.Type;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Schema(description = "Item de um Pedido (Pré-Remessa) com custos, rateio e preço de venda (visão administrativa).")
public class PreOrderItemResponseDTO {

    private Long id;
    private Long productId;
    private String productName;
    private Integer productCurrentStock;
    private BigDecimal productCurrentCostPrice;
    private BigDecimal productCurrentSalePrice;
    private String name;
    private Type type;
    private SubCategory subCategory;
    private String imageSlug;
    private Boolean hasImage;
    private String barcode;
    private Integer quantity;
    private BigDecimal baseUnitCost;
    private BigDecimal effectiveUnitCost;
    private BigDecimal profitMargin;
    private BigDecimal salePrice;
    private String notes;

    public PreOrderItemResponseDTO(PreOrderItem item) {
        this.id = item.getId();
        Product linked = item.getProduct();
        if (linked != null) {
            this.productId = linked.getId();
            this.productName = linked.getName();
            this.productCurrentStock = linked.getQuantity();
            this.productCurrentCostPrice = linked.getCostPrice();
            this.productCurrentSalePrice = linked.getSalePrice();
        }
        this.name = item.getName();
        this.type = item.getType();
        this.subCategory = item.getSubCategory();
        this.imageSlug = item.getImageSlug();
        this.hasImage = item.getImageSlug() != null
                && !item.getImageSlug().isBlank()
                && !"none".equalsIgnoreCase(item.getImageSlug());
        this.barcode = item.getBarcode();
        this.quantity = item.getQuantity();
        this.baseUnitCost = item.getBaseUnitCost();
        this.effectiveUnitCost = item.getEffectiveUnitCost();
        this.profitMargin = item.getProfitMargin();
        this.salePrice = item.getSalePrice();
        this.notes = item.getNotes();
    }
}
