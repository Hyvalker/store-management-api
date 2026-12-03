package com.hyvalker.storemanagementapi.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.math.BigDecimal;

/**
 * DTO para retorno do consolidado de métricas financeiras e de inventário do dashboard.
 */
@Data
@Schema(description = "Resumo dos principais indicadores financeiros e operacionais do dashboard.")
public class DashboardSummaryDTO {

    @Schema(description = "Receita bruta total das vendas realizadas no período filtrado.", example = "12450.00")
    private BigDecimal revenue;

    @Schema(description = "Custo total de aquisição dos produtos vendidos no período.", example = "6200.00")
    private BigDecimal salesCost;

    @Schema(description = "Resultado bruto das vendas (receita - custo dos produtos vendidos).", example = "6250.00")
    private BigDecimal grossProfit;

    @Schema(description = "Custo total das perdas e baixas registradas no período.", example = "180.00")
    private BigDecimal lossCost;

    @Schema(description = "Valor estimado de venda dos produtos perdidos no período.", example = "350.00")
    private BigDecimal lossSalesValue;

    @Schema(description = "Valor patrimonial de custo do estoque físico atual.", example = "48320.00")
    private BigDecimal inventoryCostValue;

    @Schema(description = "Valor potencial de venda do estoque físico atual.", example = "92150.00")
    private BigDecimal inventorySaleValue;
}
