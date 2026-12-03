package com.hyvalker.storemanagementapi.dto;

import com.hyvalker.storemanagementapi.model.Product;
import com.hyvalker.storemanagementapi.model.SubCategory;
import com.hyvalker.storemanagementapi.model.Type;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@Schema(description = "Produto da vitrine/catálogo público do portal do cliente (sem dados de custo ou margem).")
public class ClientCatalogProductDTO {

    private Long id;
    private String name;
    private String category;
    private String subcategory;
    private Type type;
    private SubCategory subCategory;
    private String imageSlug;
    private String unit;
    private BigDecimal salePrice;
    private Boolean hasImage;
    private Boolean inStock;

    public ClientCatalogProductDTO(Product product) {
        this.id = product.getId();
        this.name = product.getName();
        this.type = product.getType();
        this.subCategory = product.getSubCategory();
        this.category = product.getType() != null ? product.getType().name() : "PRODUCT";
        this.subcategory = product.getSubCategory() != null ? product.getSubCategory().name() : null;
        this.imageSlug = product.getImageSlug();
        this.unit = "un";
        this.salePrice = product.getSalePrice();
        this.hasImage = product.getImageSlug() != null && !product.getImageSlug().isBlank() && !"none".equalsIgnoreCase(product.getImageSlug());
        this.inStock = product.getQuantity() != null && product.getQuantity() > 0;
    }
}
