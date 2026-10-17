package com.hyvalker.storemanagementapi.dto;

import com.hyvalker.storemanagementapi.model.StockMovement;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Dados detalhados de uma perda de estoque registrada.")
public class StockLossResponseDTO {

    @Schema(description = "ID do registro de movimentação de perda", example = "101")
    private Long id;

    @Schema(description = "ID do produto", example = "15")
    private Long productId;

    @Schema(description = "Nome do produto perdido", example = "Peixe Palhaço Ocellaris")
    private String productName;

    @Schema(description = "Quantidade perdida", example = "2")
    private Integer quantity;

    @Schema(description = "Custo unitário no momento da perda", example = "45.00")
    private BigDecimal unitCostPrice;

    @Schema(description = "Custo total do prejuízo (unitCostPrice * quantity)", example = "90.00")
    private BigDecimal totalCostPrice;

    @Schema(description = "Preço unitário de venda do produto", example = "85.00")
    private BigDecimal unitSalePrice;

    @Schema(description = "Valor total de venda perdido (unitSalePrice * quantity)", example = "170.00")
    private BigDecimal totalSalePrice;

    @Schema(description = "Motivo / Causa-raiz da perda", example = "Morte Natural")
    private String reason;

    @Schema(description = "Data e hora do registro da perda")
    private LocalDateTime createdAt;

    public static StockLossResponseDTO fromEntity(StockMovement movement) {
        BigDecimal unitCost = movement.getCostPrice() != null ? movement.getCostPrice() : BigDecimal.ZERO;
        BigDecimal unitSale = movement.getSalePrice() != null ? movement.getSalePrice() : BigDecimal.ZERO;
        BigDecimal qty = BigDecimal.valueOf(movement.getQuantity() != null ? movement.getQuantity() : 0);

        return StockLossResponseDTO.builder()
                .id(movement.getId())
                .productId(movement.getProduct() != null ? movement.getProduct().getId() : null)
                .productName(movement.getProduct() != null ? movement.getProduct().getName() : "Produto Removido")
                .quantity(movement.getQuantity())
                .unitCostPrice(unitCost)
                .totalCostPrice(unitCost.multiply(qty))
                .unitSalePrice(unitSale)
                .totalSalePrice(unitSale.multiply(qty))
                .reason(movement.getReason())
                .createdAt(movement.getCreatedAt())
                .build();
    }
}
