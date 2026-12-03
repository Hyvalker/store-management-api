package com.hyvalker.storemanagementapi.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
@Schema(description = "Dados opcionais de conferência ao converter um Pedido (Pré-Remessa) em Remessa real e efetivar o estoque.")
public class ConvertPreOrderRequest {

    @Schema(description = "Data efetiva da entrada/remessa (padrão: data de hoje).", example = "2026-12-10")
    private LocalDate shipmentDate;

    @Schema(description = "Valor final confirmado do frete (se alterado na chegada).", example = "195.00")
    @DecimalMin(value = "0.0", message = "O valor do frete não pode ser negativo.")
    private BigDecimal freightCost;

    @Schema(description = "Valor final confirmado de outros custos extras.", example = "50.00")
    @DecimalMin(value = "0.0", message = "Os outros custos não podem ser negativos.")
    private BigDecimal otherCosts;

    @Schema(description = "Observações finais da conferência de chegada.", example = "Chegou 1 unidade a menos do item X")
    private String notes;

    @Schema(description = "Lista final conferida de itens que efetivamente chegaram vivos/íntegros. Se omitida, converte todos os itens atuais do pedido.")
    @Valid
    private List<CreatePreOrderItemRequest> items;
}
