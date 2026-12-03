package com.hyvalker.storemanagementapi.dto;

import com.hyvalker.storemanagementapi.model.AquariumNote;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * DTO para retorno de anotação do caderno de bordo de um aquário.
 */
@Data
@NoArgsConstructor
@Schema(description = "Registro de anotação no caderno de bordo do aquário.")
public class AquariumNoteResponseDTO {

    @Schema(description = "Identificador único da anotação.", example = "10")
    private Long id;

    @Schema(description = "Identificador do aquário associado.", example = "1")
    private Long aquariumId;

    @Schema(description = "Nome do aquário associado.", example = "Reef Principal 450L")
    private String aquariumName;

    @Schema(description = "Data de ocorrência do fato anotado.", example = "2026-04-15T10:00:00")
    private LocalDateTime noteDate;

    @Schema(description = "Título descritivo da anotação.", example = "TPA de 20% e troca de carvão ativado")
    private String title;

    @Schema(description = "Conteúdo detalhado da anotação técnica ou observação.", example = "Realizada TPA com água deionizada a 1025. Carvão ativado substituído.")
    private String content;

    @Schema(description = "Nome do autor da anotação (operador ou cliente).", example = "Carlos Silva")
    private String authorName;

    @Schema(description = "Data e hora de criação do registro no sistema.", example = "2026-04-15T10:05:00")
    private LocalDateTime createdAt;

    public AquariumNoteResponseDTO(AquariumNote note) {
        this.id = note.getId();
        this.aquariumId = note.getAquarium() != null ? note.getAquarium().getId() : null;
        this.aquariumName = note.getAquarium() != null ? note.getAquarium().getName() : null;
        this.noteDate = note.getNoteDate();
        this.title = note.getTitle();
        this.content = note.getContent();
        this.authorName = note.getAuthorName();
        this.createdAt = note.getCreatedAt();
    }
}
