package com.hyvalker.storemanagementapi.dto;

import com.hyvalker.storemanagementapi.model.Supplier;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class SupplierResponseDTO {

    @Schema(description = "ID único do fornecedor.", example = "1")
    private Long id;

    @Schema(description = "Nome ou razão social do fornecedor.", example = "AquaImports Distribuidora Ltda")
    private String name;

    @Schema(description = "CNPJ ou CPF do fornecedor.", example = "12.345.678/0001-90")
    private String document;

    @Schema(description = "Telefone de contato.", example = "(11) 98765-4321")
    private String phone;

    @Schema(description = "E-mail comercial.", example = "pedidos@aquaimports.com.br")
    private String email;

    @Schema(description = "Observações gerais.", example = "Envio aéreo às terças-feiras.")
    private String notes;

    @Schema(description = "Indica se o fornecedor está ativo.", example = "true")
    private Boolean active;

    @Schema(description = "Data de cadastro.")
    private LocalDateTime createdAt;

    @Schema(description = "Data da última atualização.")
    private LocalDateTime updatedAt;

    public SupplierResponseDTO(Supplier supplier) {
        this.id = supplier.getId();
        this.name = supplier.getName();
        this.document = supplier.getDocument();
        this.phone = supplier.getPhone();
        this.email = supplier.getEmail();
        this.notes = supplier.getNotes();
        this.active = supplier.getActive();
        this.createdAt = supplier.getCreatedAt();
        this.updatedAt = supplier.getUpdatedAt();
    }
}
