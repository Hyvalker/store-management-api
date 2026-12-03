package com.hyvalker.storemanagementapi.dto;

import com.hyvalker.storemanagementapi.model.Product;
import com.hyvalker.storemanagementapi.model.SubCategory;
import com.hyvalker.storemanagementapi.model.Type;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class ProductResponseDTO {

    @Schema(description = "ID único do produto.", example = "1")
    private Long id;

    @Schema(description = "Nome do produto.", example = "Amphiprion ocellaris (peixe-palhaço)")
    private String name;

    @Schema(description = "Tipo do produto.", example = "LIVING")
    private Type type;

    @Schema(description = "Subcategoria taxonômica do produto.", example = "MARINE_FISH")
    private SubCategory subCategory;

    @Schema(description = "Slug do arquivo de imagem do produto.", example = "peixe-palhaco-ocellaris.jpg")
    private String imageSlug;

    @Schema(description = "Quantidade disponível em estoque.", example = "10")
    private Integer quantity;

    @Schema (description = "Preço de custo unitário.", example = "50.00")
    private BigDecimal costPrice;

    @Schema(description = "Preço final de venda.", example = "85.00")
    private BigDecimal salePrice;

    @Schema(description = "Margem de lucro sobre o custo.", example = "70.00")
    private BigDecimal profitMargin;

    @Schema(description = "Código de barras do produto.", example = "7891234567890")
    private String barcode;

    @Schema(description = "Indica se o produto está ativo.", example = "true")
    private Boolean active;

    @Schema(description = "Data e hora em que o produto foi cadastrado.", example = "2026-08-09T00:30:00")
    private LocalDateTime createdAt;

    public ProductResponseDTO(Product product) {
        boolean maskCost = isCurrentUserOperatorOnly();
        this.id = product.getId();
        this.name = product.getName();
        this.type = product.getType();
        this.subCategory = product.getSubCategory();
        this.imageSlug = product.getImageSlug();
        this.quantity = product.getQuantity();
        this.costPrice = maskCost ? null : product.getCostPrice();
        this.salePrice = product.getSalePrice();
        this.profitMargin = maskCost ? null : product.getProfitMargin();
        this.barcode = product.getBarcode();
        this.active = product.getActive();
        this.createdAt = product.getCreatedAt();
    }

    private static boolean isCurrentUserOperatorOnly() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) {
            return false;
        }
        if (!auth.isAuthenticated() || auth.getAuthorities() == null || auth.getAuthorities().isEmpty()) {
            return true;
        }
        return auth.getAuthorities().stream().noneMatch(a ->
                "ROLE_ADMIN".equals(a.getAuthority()));
    }
}
