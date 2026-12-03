package com.hyvalker.storemanagementapi.dto;

import com.hyvalker.storemanagementapi.model.Operator;
import com.hyvalker.storemanagementapi.model.OperatorRole;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;

import java.time.LocalDateTime;

/**
 * Representação pública de um operador do sistema.
 * <p>
 * A senha cifrada (hash BCrypt) nunca é exposta através deste DTO.
 */
@Getter
@Schema(description = "Dados públicos do operador do sistema.")
public class OperatorResponseDTO {

    @Schema(description = "Identificador único do operador.", example = "1")
    private final Long id;

    @Schema(description = "Nome completo de exibição do operador.", example = "Carlos Silva")
    private final String name;

    @Schema(description = "Nome de usuário utilizado para login.", example = "carlos")
    private final String username;

    @Schema(description = "Perfil / papel de acesso no sistema (ADMIN ou OPERATOR).", example = "OPERATOR")
    private final OperatorRole role;

    @Schema(description = "Indica se o operador está com acesso ativo.", example = "true")
    private final Boolean active;

    @Schema(description = "Data e hora em que o operador foi cadastrado.", example = "2026-01-15T08:00:00")
    private final LocalDateTime createdAt;

    @Schema(description = "Data e hora do último acesso ao sistema.", example = "2026-04-20T17:45:00")
    private final LocalDateTime lastLoginAt;

    public OperatorResponseDTO(Operator operator) {
        this.id = operator.getId();
        this.name = operator.getName();
        this.username = operator.getUsername();
        this.role = operator.getRole();
        this.active = operator.getActive();
        this.createdAt = operator.getCreatedAt();
        this.lastLoginAt = operator.getLastLoginAt();
    }
}
