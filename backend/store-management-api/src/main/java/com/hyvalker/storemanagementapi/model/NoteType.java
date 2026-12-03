package com.hyvalker.storemanagementapi.model;

import io.swagger.v3.oas.annotations.media.Schema;

/**
 * Categoria das anotações e apontamentos internos do sistema:
 * MISSING_PHOTO (Solicitação de imagem para catálogo),
 * SUGGESTION (Sugestão de melhoria ou novo item),
 * BUG_REPORT (Relato de inconsistência operacional),
 * GENERAL (Anotação geral interna).
 */
@Schema(description = "Tipo da anotação do sistema: MISSING_PHOTO, SUGGESTION, BUG_REPORT ou GENERAL.")
public enum NoteType {
    MISSING_PHOTO,
    SUGGESTION,
    BUG_REPORT,
    GENERAL
}
