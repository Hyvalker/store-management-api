package com.hyvalker.storemanagementapi.dto;

import com.hyvalker.storemanagementapi.model.PreOrder;
import com.hyvalker.storemanagementapi.model.PreOrderItem;
import com.hyvalker.storemanagementapi.model.SubCategory;
import com.hyvalker.storemanagementapi.model.Type;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@Schema(description = "Item sanitizado do Catálogo de Pré-pedidos (sem custos, margens ou dados confidenciais de fornecedores).")
public class ClientPreOrderItemDTO {

    private Long id;
    private Long preOrderId;
    private String preOrderTitle;
    private LocalDate expectedArrivalDate;
    private Long productId;
    private String name;
    private String category;
    private String subcategory;
    private Type type;
    private SubCategory subCategory;
    private String imageSlug;
    private Boolean hasImage;
    private BigDecimal salePrice;
    private Integer quantity;
    private String notes;

    public ClientPreOrderItemDTO(PreOrderItem item) {
        this.id = item.getId();
        PreOrder parent = item.getPreOrder();
        if (parent != null) {
            this.preOrderId = parent.getId();
            this.preOrderTitle = parent.getTitle() != null && !parent.getTitle().isBlank()
                    ? parent.getTitle()
                    : "Pedido #" + parent.getId();
            this.expectedArrivalDate = parent.getExpectedArrivalDate();
        }
        if (item.getProduct() != null) {
            this.productId = item.getProduct().getId();
        }
        this.name = item.getName();
        this.type = item.getType();
        this.subCategory = item.getSubCategory();
        this.category = item.getType() != null ? item.getType().name() : "PRODUCT";
        this.subcategory = item.getSubCategory() != null ? item.getSubCategory().name() : null;
        this.imageSlug = item.getImageSlug();
        this.hasImage = item.getImageSlug() != null
                && !item.getImageSlug().isBlank()
                && !"none".equalsIgnoreCase(item.getImageSlug());
        this.salePrice = item.getSalePrice();
        this.quantity = item.getQuantity();
        this.notes = item.getNotes();
    }
}
