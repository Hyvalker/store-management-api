package com.hyvalker.storemanagementapi.dto;

import com.hyvalker.storemanagementapi.model.AquariumType;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;

/**
 * DTO para criação ou atualização de um aquário de cliente.
 */
@Data
@Schema(description = "Dados para cadastro ou atualização de um aquário de cliente.")
public class CreateAquariumRequest {

    @Schema(description = "Identificador único do cliente proprietário.", example = "42")
    @NotNull(message = "O ID do cliente é obrigatório.")
    private Long userId;

    @Schema(description = "Nome ou identificação do aquário.", example = "Reef Principal 450L")
    @NotBlank(message = "O nome do aquário é obrigatório.")
    private String name;

    @Schema(description = "Tipo do ecossistema do aquário (MARINE ou FRESHWATER). Padrão: MARINE.", example = "MARINE")
    private AquariumType type = AquariumType.MARINE;

    @Schema(description = "Volume total de água em litros.", example = "450.0")
    @Positive(message = "O volume em litros deve ser maior que zero.")
    private Double volumeLiters;

    @Schema(description = "Observações técnicas, setup de filtragem e histórico inicial.", example = "Sump de 120L, skimmer Curve 7, iluminação Hydra 32HD")
    private String description;
}
