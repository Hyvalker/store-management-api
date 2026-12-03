package com.hyvalker.storemanagementapi.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * DTO para cadastro ou atualização de anotação no caderno de bordo de um aquário.
 */
@Data
@Schema(description = "Dados para criação ou atualização de uma anotação de aquário.")
public class CreateAquariumNoteRequest {

    @Schema(description = "Identificador do aquário (preenchido automaticamente via URL se aplicável).", example = "1")
    private Long aquariumId;

    @Schema(description = "Data e hora do evento a ser registrado. Padrão: momento atual.", example = "2026-04-15T10:00:00")
    private LocalDateTime noteDate = LocalDateTime.now();

    @Schema(description = "Título ou resumo da anotação.", example = "TPA de 20% e troca de carvão ativado")
    private String title;

    @Schema(description = "Texto completo e detalhado da observação ou procedimento executado.", example = "Realizada TPA com água deionizada a 1025. Carvão ativado substituído.")
    @NotBlank(message = "O conteúdo da anotação não pode ficar vazio.")
    private String content;

    @Schema(description = "Nome do autor da anotação.", example = "Carlos Silva")
    private String authorName;
}
