package com.hyvalker.storemanagementapi.dto;

import com.hyvalker.storemanagementapi.model.NoteType;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;

/**
 * DTO para cadastro de anotações internas, sugestões de compra ou pedidos de foto.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Dados para cadastro de uma nova anotação do sistema, sugestão ou solicitação de foto.")
public class CreateSystemNoteDTO {

    @Schema(description = "Tipo da anotação (INTERNAL_NOTE, PHOTO_REQUEST, CATALOG_SUGGESTION, RESTOCK_REQUEST).", example = "PHOTO_REQUEST")
    @NotNull(message = "O tipo da anotação é obrigatório.")
    private NoteType type;

    @Schema(description = "Título ou assunto da anotação.", example = "Foto oficial necessária para Peixe-palhaço")
    @NotBlank(message = "O título da anotação é obrigatório.")
    @Size(max = 200, message = "O título pode ter no máximo 200 caracteres.")
    private String title;

    @Schema(description = "Descrição detalhada da anotação ou solicitação.", example = "Item recém-chegado da quarentena, tirar foto real no aquário de corais.")
    private String content;

    @Schema(description = "ID do produto relacionado, caso a anotação seja associada a um item do estoque.", example = "15")
    private Long productId;

    @Schema(description = "Nome do produto relacionado.", example = "Amphiprion ocellaris (peixe-palhaço)")
    private String productName;

    @Schema(description = "Nome do autor da anotação (preenchido automaticamente com o usuário autenticado caso omitido).", example = "Carlos Silva")
    private String authorName;
}
