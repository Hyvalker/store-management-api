package com.hyvalker.storemanagementapi.dto;

import com.hyvalker.storemanagementapi.model.NoteStatus;
import com.hyvalker.storemanagementapi.model.NoteType;
import com.hyvalker.storemanagementapi.model.SystemNote;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

import java.time.LocalDateTime;

/**
 * DTO para retorno de anotações do sistema, solicitações de fotos ou sugestões.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Detalhes de uma anotação, sugestão ou solicitação do sistema.")
public class SystemNoteResponseDTO {

    @Schema(description = "Identificador único da anotação.", example = "7")
    private Long id;

    @Schema(description = "Tipo da anotação.", example = "PHOTO_REQUEST")
    private NoteType type;

    @Schema(description = "Título ou assunto da anotação.", example = "Foto oficial necessária para Peixe-palhaço")
    private String title;

    @Schema(description = "Conteúdo detalhado da anotação.", example = "Item recém-chegado da quarentena, tirar foto real no aquário de corais.")
    private String content;

    @Schema(description = "Status da anotação (PENDING, RESOLVED).", example = "PENDING")
    private NoteStatus status;

    @Schema(description = "ID do produto vinculado, se houver.", example = "15")
    private Long productId;

    @Schema(description = "Nome do produto vinculado, se houver.", example = "Amphiprion ocellaris (peixe-palhaço)")
    private String productName;

    @Schema(description = "Nome do autor que criou a anotação.", example = "Carlos Silva")
    private String authorName;

    @Schema(description = "Data e hora de criação da anotação.", example = "2026-04-20T09:15:00")
    private LocalDateTime createdAt;

    @Schema(description = "Data e hora em que a anotação foi resolvida.", example = "2026-04-21T11:30:00")
    private LocalDateTime resolvedAt;

    @Schema(description = "Nome do operador que resolveu a anotação.", example = "admin")
    private String resolvedBy;

    public SystemNoteResponseDTO(SystemNote entity) {
        this.id = entity.getId();
        this.type = entity.getType();
        this.title = entity.getTitle();
        this.content = entity.getContent();
        this.status = entity.getStatus();
        this.productId = entity.getProductId();
        this.productName = entity.getProductName();
        this.authorName = entity.getAuthorName();
        this.createdAt = entity.getCreatedAt();
        this.resolvedAt = entity.getResolvedAt();
        this.resolvedBy = entity.getResolvedBy();
    }
}
