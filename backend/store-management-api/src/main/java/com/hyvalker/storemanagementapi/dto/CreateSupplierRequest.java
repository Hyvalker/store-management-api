package com.hyvalker.storemanagementapi.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CreateSupplierRequest {

    @Schema(description = "Nome ou razão social do fornecedor.", example = "AquaImports Distribuidora Ltda")
    @NotBlank(message = "O nome do fornecedor é obrigatório.")
    @Size(max = 255, message = "O nome do fornecedor deve ter no máximo 255 caracteres.")
    private String name;

    @Schema(description = "CNPJ ou CPF do fornecedor.", example = "12.345.678/0001-90")
    @Size(max = 30, message = "O CNPJ/CPF deve ter no máximo 30 caracteres.")
    private String document;

    @Schema(description = "Telefone ou WhatsApp de contato do fornecedor.", example = "(11) 98765-4321")
    @Size(max = 40, message = "O telefone deve ter no máximo 40 caracteres.")
    private String phone;

    @Schema(description = "E-mail comercial do fornecedor.", example = "pedidos@aquaimports.com.br")
    @Email(message = "Informe um e-mail válido.")
    @Size(max = 150, message = "O e-mail deve ter no máximo 150 caracteres.")
    private String email;

    @Schema(description = "Observações gerais sobre prazos, frete aéreo, condições comerciais.", example = "Envio aéreo às terças e quintas.")
    private String notes;
}
