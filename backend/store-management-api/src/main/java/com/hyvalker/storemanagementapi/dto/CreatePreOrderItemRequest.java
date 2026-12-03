package com.hyvalker.storemanagementapi.dto;

import com.hyvalker.storemanagementapi.model.SubCategory;
import com.hyvalker.storemanagementapi.model.Type;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Schema(description = "Item de um pedido de pré-remessa (cotação de fornecedor).")
public class CreatePreOrderItemRequest {

    @Schema(description = "ID do item existente (informado apenas em atualizações para preservar foto vinculada).", example = "12")
    private Long id;

    @Schema(description = "ID do produto já existente no catálogo (opcional; nulo se for item novo).", example = "5")
    private Long productId;

    @Schema(description = "Nome do produto ou espécie.", example = "Yellow Tang (Zebrasoma flavescens)")
    @NotBlank(message = "O nome do item é obrigatório.")
    private String name;

    @Schema(description = "Tipo do item (LIVING ou PRODUCT).", example = "LIVING")
    @NotNull(message = "O tipo do item (LIVING ou PRODUCT) é obrigatório.")
    private Type type;

    @Schema(description = "Subcategoria taxonômica ou de produto.", example = "MARINE_FISH")
    private SubCategory subCategory;

    @Schema(description = "Slug ou URL de imagem opcional (preservado se já houver upload próprio).", example = "yellow-tang.jpg")
    private String imageSlug;

    @Schema(description = "Código de barras opcional (usado ao criar produto novo na efetivação).", example = "7891234567890")
    private String barcode;

    @Schema(description = "Quantidade cotada / esperada.", example = "4")
    @NotNull(message = "A quantidade é obrigatória.")
    @Min(value = 1, message = "A quantidade deve ser no mínimo 1.")
    private Integer quantity;

    @Schema(description = "Preço de custo unitário base informado pelo fornecedor.", example = "420.00")
    @NotNull(message = "O custo unitário base é obrigatório.")
    @DecimalMin(value = "0.0", message = "O custo unitário base não pode ser negativo.")
    private BigDecimal baseUnitCost;

    @Schema(description = "Margem de lucro percentual sobre o custo efetivo (opcional).", example = "80.00")
    @DecimalMin(value = "0.0", message = "A margem de lucro não pode ser negativa.")
    private BigDecimal profitMargin;

    @Schema(description = "Preço de venda ao cliente (usado no catálogo de pré-pedidos e na conversão).", example = "850.00")
    @NotNull(message = "O preço de venda é obrigatório.")
    @DecimalMin(value = "0.0", message = "O preço de venda não pode ser negativo.")
    private BigDecimal salePrice;

    @Schema(description = "Observação opcional do item (ex: Tamanho M, Casal, Muda).", example = "Tamanho M")
    private String notes;
}
