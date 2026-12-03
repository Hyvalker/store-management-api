package com.hyvalker.storemanagementapi.model;

import io.swagger.v3.oas.annotations.media.Schema;

/**
 * Status do ciclo de vida de uma remessa de entrada de mercadorias:
 * PENDING (Pendente - rascunho/conferência, ainda não movimentou o estoque),
 * COMPLETED (Concluída - efetivada no estoque, CMP recalculado e preços atualizados).
 */
@Schema(description = "Status da remessa de entrada: PENDING (Pendente) ou COMPLETED (Concluída).")
public enum InboundShipmentStatus {
    PENDING,
    COMPLETED
}
