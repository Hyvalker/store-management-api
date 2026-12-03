package com.hyvalker.storemanagementapi.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class CreateInboundShipmentItemRequest {

    @Schema(description = "ID do produto no catálogo.", example = "1")
    @NotNull(message = "O produto do item é obrigatório.")
    private Long productId;

    @Schema(description = "Quantidade recebida na remessa.", example = "10")
    @NotNull(message = "A quantidade do item é obrigatória.")
    @Min(value = 1, message = "A quantidade de cada item deve ser pelo menos 1.")
    private Integer quantity;

    @Schema(description = "Preço de custo unitário base (sem rateio de frete/extras).", example = "45.00")
    @NotNull(message = "O custo unitário base é obrigatório.")
    @PositiveOrZero(message = "O custo unitário base não pode ser negativo.")
    private BigDecimal baseUnitCost;

    @Schema(description = "Sugestão opcional de novo preço de venda para atualizar o produto ao concluir a remessa.", example = "89.90")
    @PositiveOrZero(message = "O novo preço de venda não pode ser negativo.")
    private BigDecimal suggestedSalePrice;
}
