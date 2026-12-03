package com.hyvalker.storemanagementapi.controller;

import com.hyvalker.storemanagementapi.dto.StoreSettingDTO;
import com.hyvalker.storemanagementapi.dto.UpdateStoreSettingRequest;
import com.hyvalker.storemanagementapi.exception.ApiError;
import com.hyvalker.storemanagementapi.service.StoreSettingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Controller responsável pelo gerenciamento de configurações globais e regras de negócio da loja
 * (ex: percentuais de desconto por modalidade de pagamento, parâmetros do sistema Balling, faixas ideais de água).
 */
@Tag(name = "Settings", description = "Endpoints para gerenciamento de configurações globais e regras da loja.")
@RestController
@RequestMapping("/settings")
@RequiredArgsConstructor
public class StoreSettingController {

    private final StoreSettingService storeSettingService;

    /**
     * Obtém todas as configurações ativas da loja em formato de mapa chave-valor para consumo simplificado pelo frontend.
     *
     * @return Mapa de configurações estruturado em pares de string (chave -> valor serializado).
     */
    @Operation(
            summary = "Obtém todas as configurações da loja em formato de mapa chave-valor.",
            description = "Retorna um dicionário JSON com todas as chaves de configuração conhecidas (regras de desconto, limites de dosagem, etc.)."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Configurações listadas com sucesso.")
    })
    @GetMapping
    public ResponseEntity<Map<String, String>> getAllSettings() {
        return ResponseEntity.ok(storeSettingService.findAllAsMap());
    }

    /**
     * Obtém o registro detalhado de uma configuração específica a partir de sua chave identificadora.
     *
     * @param key Chave identificadora da configuração (ex: PAYMENT_DISCOUNTS).
     * @return DTO com a chave, valor, data da última alteração e operador responsável.
     */
    @Operation(
            summary = "Obtém uma configuração específica pelo nome da chave.",
            description = "Retorna os detalhes e metadados de auditoria de uma configuração da loja."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Configuração retornada com sucesso."),
            @ApiResponse(responseCode = "404", description = "Configuração não encontrada para a chave informada.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @GetMapping("/{key}")
    public ResponseEntity<StoreSettingDTO> getSettingByKey(
            @Parameter(description = "Chave identificadora da configuração.", example = "PAYMENT_DISCOUNTS", required = true)
            @PathVariable String key) {
        return storeSettingService.findByKey(key)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Salva ou atualiza o valor de uma configuração global da loja (operação restrita a administradores).
     *
     * @param key            Chave identificadora da configuração a ser salva.
     * @param request        Objeto com o novo valor serializado em texto/JSON.
     * @param authentication Dados de autenticação do operador que realizou a alteração.
     * @return Configuração atualizada com dados de auditoria.
     */
    @Operation(
            summary = "Salva ou atualiza uma configuração global da loja.",
            description = "Atualiza o valor da chave e registra no log de auditoria o operador responsável pela modificação (exclusivo para ADMIN ou SUPER_ADMIN)."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Configuração salva com sucesso."),
            @ApiResponse(responseCode = "400", description = "Dados inválidos fornecidos no payload.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Apenas administradores podem alterar configurações globais.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PutMapping("/{key}")
    public ResponseEntity<StoreSettingDTO> updateSetting(
            @Parameter(description = "Chave identificadora da configuração a atualizar.", example = "PAYMENT_DISCOUNTS", required = true)
            @PathVariable String key,
            @Valid @RequestBody UpdateStoreSettingRequest request,
            Authentication authentication) {

        String operatorName = (authentication != null && authentication.getName() != null)
                ? authentication.getName()
                : "admin";

        StoreSettingDTO updated = storeSettingService.saveSetting(key, request.getValue(), operatorName);
        return ResponseEntity.ok(updated);
    }
}
