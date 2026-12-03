package com.hyvalker.storemanagementapi.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

/**
 * DTO que representa um item individual extraído de uma nota fiscal de fornecedor.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Item ou mercadoria extraída da nota fiscal de fornecedor.")
public class InvoiceItemDTO {

    @Schema(description = "Descrição comercial do item ou produto constante na nota.", example = "Ração Tetra Marine Flakes 100g")
    private String name;

    @Schema(description = "Código do produto informado pelo fornecedor (cProd).", example = "TETRA-7781")
    private String code;

    @Schema(description = "Nomenclatura Comum do Mercosul (NCM) do produto.", example = "23091000")
    private String ncm;

    @Schema(description = "Quantidade faturada do item.", example = "10")
    private BigDecimal quantity;

    @Schema(description = "Valor unitário de compra do item.", example = "35.50")
    private BigDecimal unitPrice;

    @Schema(description = "Valor total do item na nota (quantidade x valor unitário).", example = "355.00")
    private BigDecimal totalPrice;
}
