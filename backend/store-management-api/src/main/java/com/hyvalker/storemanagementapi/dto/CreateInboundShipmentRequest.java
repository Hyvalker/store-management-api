package com.hyvalker.storemanagementapi.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
public class CreateInboundShipmentRequest {

    @Schema(description = "ID do fornecedor da remessa.", example = "1")
    @NotNull(message = "O fornecedor da remessa é obrigatório.")
    private Long supplierId;

    @Schema(description = "Data da remessa (AAAA-MM-DD). Caso omitida, usa a data atual.", example = "2026-11-29")
    private LocalDate shipmentDate;

    @Schema(description = "Valor total do frete da remessa.", example = "150.00")
    @PositiveOrZero(message = "O valor do frete não pode ser negativo.")
    private BigDecimal freightCost = BigDecimal.ZERO;

    @Schema(description = "Outros custos extras da remessa (caixas de isopor, oxigênio, taxas).", example = "45.00")
    @PositiveOrZero(message = "Os outros custos não podem ser negativos.")
    private BigDecimal otherCosts = BigDecimal.ZERO;

    @Schema(description = "Observações sobre o recebimento, número de nota fiscal ou lote.", example = "Caixa aérea LATAM Cargo - 2 volumes.")
    private String notes;

    @Schema(description = "Lista de itens que compõem a remessa.")
    @NotEmpty(message = "A remessa deve conter pelo menos um item.")
    @Valid
    private List<CreateInboundShipmentItemRequest> items;
}
