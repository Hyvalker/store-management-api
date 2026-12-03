package com.hyvalker.storemanagementapi.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Data;

import java.math.BigDecimal;

/**
 * DTO para registro de nova entrada ou reposição de mercadoria no estoque.
 */
@Data
@Schema(description = "Dados para registrar uma nova entrada ou reposição de estoque de mercadoria.")
public class CreateStockEntryRequest {

    @Schema(
            description = "ID do produto que receberá a entrada de estoque.",
            example = "1"
    )
    @NotNull(message = "O produto deve ser informado.")
    private Long productId;

    @Schema(
            description = "Quantidade recebida na entrada (0 permitido para reajuste de preço auditado por administrador).",
            example = "10"
    )
    @NotNull(message = "A quantidade deve ser informada.")
    @PositiveOrZero(message = "A quantidade não pode ser negativa.")
    private Integer quantity;

    @Schema(
            description = "Preço de custo unitário desta entrada.",
            example = "25.00"
    )
    @NotNull(message = "O preço de custo deve ser informado.")
    @PositiveOrZero(message = "O preço de custo não pode ser negativo.")
    private BigDecimal costPrice;

    @Schema(
            description = "Preço de venda unitário desta entrada. Informe este campo ou profitMargin.",
            example = "40.00"
    )
    @PositiveOrZero(message = "O preço de venda não pode ser negativo.")
    private BigDecimal salePrice;

    @Schema(
            description = "Markup / margem de lucro sobre o custo da entrada. Informe este campo ou salePrice.",
            example = "60.00"
    )
    @PositiveOrZero(message = "A margem de lucro não pode ser negativa.")
    private BigDecimal profitMargin;

}
