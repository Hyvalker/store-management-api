package com.hyvalker.storemanagementapi.model;

import io.swagger.v3.oas.annotations.media.Schema;

/**
 * Status do ciclo de vida de um pedido de venda:
 * PAID (Pago e finalizado),
 * PENDING (Aguardando quitação / em aberto),
 * CANCELED (Cancelado com estorno de estoque).
 */
@Schema(description = "Status do pedido: PAID (Pago), PENDING (Pendente), CANCELED (Cancelado).")
public enum OrderStatus {
    PAID,
    PENDING,
    CANCELED
}
