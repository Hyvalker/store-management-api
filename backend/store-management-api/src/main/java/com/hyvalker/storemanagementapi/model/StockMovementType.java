package com.hyvalker.storemanagementapi.model;

import io.swagger.v3.oas.annotations.media.Schema;

/**
 * Natureza da movimentação física no estoque:
 * ENTRY (Entrada/reposição de compras),
 * SALE (Saída por venda faturada),
 * LOSS (Saída por perda, óbito ou avaria),
 * RETURN (Entrada por devolução/estorno de pedido).
 */
@Schema(description = "Tipo de movimentação física no estoque: ENTRY (Entrada), SALE (Venda), LOSS (Perda), RETURN (Devolução/Estorno).")
public enum StockMovementType {
    ENTRY,
    SALE,
    LOSS,
    RETURN
}
