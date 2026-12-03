package com.hyvalker.storemanagementapi.dto;

import com.hyvalker.storemanagementapi.model.InboundShipmentItem;
import com.hyvalker.storemanagementapi.model.Product;
import com.hyvalker.storemanagementapi.model.SubCategory;
import com.hyvalker.storemanagementapi.model.Type;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class InboundShipmentItemResponseDTO {

    @Schema(description = "ID do item na remessa.", example = "1")
    private Long id;

    @Schema(description = "ID do produto vinculado.", example = "10")
    private Long productId;

    @Schema(description = "Nome do produto no catálogo.", example = "Peixe-palhaço Comum (Amphiprion ocellaris)")
    private String productName;

    @Schema(description = "Tipo do produto (LIVING ou PRODUCT).", example = "LIVING")
    private Type productType;

    @Schema(description = "Subcategoria taxonômica do produto.", example = "MARINE_FISH")
    private SubCategory productSubCategory;

    @Schema(description = "Estoque atual do produto no catálogo.", example = "12")
    private Integer productCurrentStock;

    @Schema(description = "Custo atual do produto no catálogo.", example = "45.00")
    private BigDecimal productCurrentCostPrice;

    @Schema(description = "Preço de venda atual do produto no catálogo.", example = "85.00")
    private BigDecimal productCurrentSalePrice;

    @Schema(description = "Quantidade recebida nesta remessa.", example = "10")
    private Integer quantity;

    @Schema(description = "Custo unitário base (sem rateio).", example = "40.00")
    private BigDecimal baseUnitCost;

    @Schema(description = "Custo unitário efetivo calculado após rateio pró-rata de frete e outros custos.", example = "44.50")
    private BigDecimal effectiveUnitCost;

    @Schema(description = "Sugestão opcional de novo preço de venda.", example = "89.90")
    private BigDecimal suggestedSalePrice;

    public InboundShipmentItemResponseDTO(InboundShipmentItem item) {
        this.id = item.getId();
        Product product = item.getProduct();
        if (product != null) {
            this.productId = product.getId();
            this.productName = product.getName();
            this.productType = product.getType();
            this.productSubCategory = product.getSubCategory();
            this.productCurrentStock = product.getQuantity();
            this.productCurrentCostPrice = product.getCostPrice();
            this.productCurrentSalePrice = product.getSalePrice();
        }
        this.quantity = item.getQuantity();
        this.baseUnitCost = item.getBaseUnitCost();
        this.effectiveUnitCost = item.getEffectiveUnitCost();
        this.suggestedSalePrice = item.getSuggestedSalePrice();
    }
}
