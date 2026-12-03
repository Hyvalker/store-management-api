package com.hyvalker.storemanagementapi.controller;

import com.hyvalker.storemanagementapi.dto.CreateSupplierRequest;
import com.hyvalker.storemanagementapi.dto.SupplierResponseDTO;
import com.hyvalker.storemanagementapi.dto.UpdateSupplierRequest;
import com.hyvalker.storemanagementapi.exception.ApiError;
import com.hyvalker.storemanagementapi.exception.SupplierNotFoundException;
import com.hyvalker.storemanagementapi.service.SupplierService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Controller responsável pelo CRUD de fornecedores da loja.
 */
@Tag(name = "Suppliers", description = "Endpoints para gerenciamento de fornecedores de mercadorias e seres vivos.")
@RestController
@RequestMapping("/suppliers")
@RequiredArgsConstructor
public class SupplierController {

    private final SupplierService supplierService;

    @Operation(
            summary = "Lista os fornecedores cadastrados.",
            description = "Retorna todos os fornecedores ativos por padrão, ou inclui inativos quando includeInactive=true."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Fornecedores listados com sucesso.")
    })
    @GetMapping
    public List<SupplierResponseDTO> findAll(
            @Parameter(description = "Define se fornecedores desativados devem ser incluídos.", example = "false")
            @RequestParam(required = false, defaultValue = "false") boolean includeInactive
    ) {
        return supplierService.findAll(includeInactive);
    }

    @Operation(summary = "Busca um fornecedor pelo ID.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Fornecedor encontrado."),
            @ApiResponse(responseCode = "404", description = "Fornecedor não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @GetMapping("/{id}")
    public ResponseEntity<SupplierResponseDTO> findById(
            @Parameter(description = "Identificador do fornecedor.", example = "1", required = true)
            @PathVariable Long id
    ) {
        SupplierResponseDTO response = supplierService.findById(id)
                .orElseThrow(() -> new SupplierNotFoundException("Fornecedor não encontrado."));
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "Cadastra um novo fornecedor.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "201", description = "Fornecedor cadastrado com sucesso."),
            @ApiResponse(responseCode = "400", description = "Dados inválidos na requisição.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PostMapping
    public ResponseEntity<SupplierResponseDTO> create(@Valid @RequestBody CreateSupplierRequest request) {
        SupplierResponseDTO created = supplierService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @Operation(summary = "Atualiza os dados de um fornecedor existente.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Fornecedor atualizado com sucesso."),
            @ApiResponse(responseCode = "400", description = "Dados inválidos na requisição.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Fornecedor não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PutMapping("/{id}")
    public ResponseEntity<SupplierResponseDTO> update(
            @PathVariable Long id,
            @Valid @RequestBody UpdateSupplierRequest request
    ) {
        return ResponseEntity.ok(supplierService.update(id, request));
    }

    @Operation(summary = "Desativa logicamente um fornecedor.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "204", description = "Fornecedor desativado com sucesso."),
            @ApiResponse(responseCode = "404", description = "Fornecedor não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deactivate(@PathVariable Long id) {
        supplierService.deactivate(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Reativa um fornecedor previamente desativado.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Fornecedor reativado com sucesso."),
            @ApiResponse(responseCode = "400", description = "Fornecedor já ativo ou CNPJ/CPF em conflito.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Fornecedor não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PatchMapping("/{id}/reactivate")
    public ResponseEntity<SupplierResponseDTO> reactivate(@PathVariable Long id) {
        return ResponseEntity.ok(supplierService.reactivate(id));
    }
}
