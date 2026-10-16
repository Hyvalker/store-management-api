package com.hyvalker.storemanagementapi.dto;

import com.hyvalker.storemanagementapi.model.NoteType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateSystemNoteDTO {

    @NotNull(message = "O tipo da anotação é obrigatório.")
    private NoteType type;

    @NotBlank(message = "O título da anotação é obrigatório.")
    @Size(max = 200, message = "O título pode ter no máximo 200 caracteres.")
    private String title;

    private String content;

    private Long productId;

    private String productName;

    private String authorName;
}
