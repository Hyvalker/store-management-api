package com.hyvalker.storemanagementapi.dto;

import com.hyvalker.storemanagementapi.model.Aquarium;
import com.hyvalker.storemanagementapi.model.AquariumType;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * DTO para retorno de dados cadastrais e estatísticos de um aquário.
 */
@Data
@NoArgsConstructor
@Schema(description = "Dados detalhados do aquário do cliente, incluindo contagem de testes e anotações.")
public class AquariumResponseDTO {

    @Schema(description = "Identificador único do aquário.", example = "1")
    private Long id;

    @Schema(description = "Identificador do cliente proprietário do aquário.", example = "42")
    private Long userId;

    @Schema(description = "Nome do cliente proprietário do aquário.", example = "Carlos Drumond")
    private String userName;

    @Schema(description = "Nome descritivo ou apelido do aquário.", example = "Reef Principal 450L")
    private String name;

    @Schema(description = "Tipo do ecossistema do aquário (MARINE ou FRESHWATER).", example = "MARINE")
    private AquariumType type;

    @Schema(description = "Volume total do aquário em litros.", example = "450.0")
    private Double volumeLiters;

    @Schema(description = "Observações ou detalhes técnicos do sistema (ex: sump, iluminação, fauna).", example = "Sump de 120L, skimmer Curve 7, iluminação Hydra 32HD")
    private String description;

    @Schema(description = "Data e hora do cadastro do aquário.", example = "2026-03-10T14:30:00")
    private LocalDateTime createdAt;

    @Schema(description = "Quantidade total de testes de parâmetros d'água registrados para este aquário.", example = "12")
    private long testsCount;

    @Schema(description = "Quantidade total de anotações no caderno de bordo deste aquário.", example = "5")
    private long notesCount;

    public AquariumResponseDTO(Aquarium aquarium, long testsCount, long notesCount) {
        this.id = aquarium.getId();
        this.userId = aquarium.getUser() != null ? aquarium.getUser().getId() : null;
        this.userName = aquarium.getUser() != null ? aquarium.getUser().getName() : null;
        this.name = aquarium.getName();
        this.type = aquarium.getType();
        this.volumeLiters = aquarium.getVolumeLiters();
        this.description = aquarium.getDescription();
        this.createdAt = aquarium.getCreatedAt();
        this.testsCount = testsCount;
        this.notesCount = notesCount;
    }
}
