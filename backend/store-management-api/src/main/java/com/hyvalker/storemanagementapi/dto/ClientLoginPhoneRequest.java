package com.hyvalker.storemanagementapi.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
@Schema(description = "Requisição de login no portal do cliente via número de telefone cadastrado.")
public class ClientLoginPhoneRequest {

    @NotBlank(message = "O telefone ou WhatsApp é obrigatório.")
    @Schema(description = "Número do WhatsApp ou telefone cadastrado na loja.", example = "(21) 99999-9999")
    private String phoneNumber;
}
