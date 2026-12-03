package com.hyvalker.storemanagementapi.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
@Schema(description = "Dados para criação ou atualização de um Pedido (Pré-Remessa).")
public class CreatePreOrderRequest {

    @Schema(description = "Título identificador do pedido (opcional).", example = "Lote Marinhos Dezembro")
    private String title;

    @Schema(description = "ID do fornecedor do pedido.", example = "1")
    @NotNull(message = "O fornecedor é obrigatório.")
    private Long supplierId;

    @Schema(description = "Data prevista de chegada na loja (opcional).", example = "2026-12-10")
    private LocalDate expectedArrivalDate;

    @Schema(description = "Valor estimado/cotado do frete para rateio.", example = "180.00")
    @DecimalMin(value = "0.0", message = "O valor do frete não pode ser negativo.")
    private BigDecimal freightCost;

    @Schema(description = "Outros custos extras estimados (isopor, oxigênio, taxas).", example = "45.00")
    @DecimalMin(value = "0.0", message = "Os outros custos não podem ser negativos.")
    private BigDecimal otherCosts;

    @Schema(description = "Observações gerais do pedido.", example = "Cotação sujeita a confirmação de embarque")
    private String notes;

    @Schema(description = "Itens incluídos na pré-remessa.")
    @NotEmpty(message = "O pedido deve conter pelo menos um item.")
    @Valid
    private List<CreatePreOrderItemRequest> items;
}
