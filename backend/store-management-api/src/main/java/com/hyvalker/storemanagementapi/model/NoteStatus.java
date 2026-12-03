package com.hyvalker.storemanagementapi.model;

import io.swagger.v3.oas.annotations.media.Schema;

/**
 * Estado de resolução de uma anotação ou solicitação interna:
 * PENDING (Pendente de análise / ação),
 * RESOLVED (Concluída e resolvida).
 */
@Schema(description = "Status da anotação: PENDING (Pendente) ou RESOLVED (Resolvida).")
public enum NoteStatus {
    PENDING,
    RESOLVED
}
