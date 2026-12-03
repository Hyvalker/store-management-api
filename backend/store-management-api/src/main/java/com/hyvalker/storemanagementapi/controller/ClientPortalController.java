package com.hyvalker.storemanagementapi.controller;

import com.hyvalker.storemanagementapi.dto.AquariumNoteResponseDTO;
import com.hyvalker.storemanagementapi.dto.AquariumResponseDTO;
import com.hyvalker.storemanagementapi.dto.ClientCatalogProductDTO;
import com.hyvalker.storemanagementapi.dto.ClientLoginPhoneRequest;
import com.hyvalker.storemanagementapi.dto.ClientPortalUserDTO;
import com.hyvalker.storemanagementapi.dto.ClientPreOrderItemDTO;
import com.hyvalker.storemanagementapi.dto.WaterParameterTestResponseDTO;
import com.hyvalker.storemanagementapi.service.ClientPortalService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Controller público e seguro para o Portal do Cliente (PWA / Meu Aquário).
 * Autenticação por token exclusivo ou número de WhatsApp sem senha.
 */
@Tag(name = "Client Portal", description = "Endpoints de autoatendimento para clientes (Meu Aquário & Vitrine da Loja).")
@RestController
@RequestMapping("/client-portal")
@RequiredArgsConstructor
public class ClientPortalController {

    private final ClientPortalService clientPortalService;

    private String resolveToken(String headerToken, String queryToken) {
        if (headerToken != null && !headerToken.isBlank()) {
            return headerToken.trim();
        }
        if (queryToken != null && !queryToken.isBlank()) {
            return queryToken.trim();
        }
        throw new IllegalArgumentException("Token de acesso não informado.");
    }

    @Operation(summary = "Valida o token do cliente e retorna seus dados de perfil.")
    @GetMapping("/auth")
    public ResponseEntity<ClientPortalUserDTO> validateToken(
            @RequestParam("token") String token
    ) {
        return ResponseEntity.ok(clientPortalService.validateToken(token));
    }

    @Operation(summary = "Autentica o cliente via número de WhatsApp completo com DDD cadastrado na loja.")
    @PostMapping("/login-phone")
    public ResponseEntity<ClientPortalUserDTO> loginPhone(
            @Valid @RequestBody ClientLoginPhoneRequest request,
            HttpServletRequest httpRequest
    ) {
        String clientIp = resolveClientIp(httpRequest);
        return ResponseEntity.ok(clientPortalService.loginByPhone(request.getPhoneNumber(), clientIp));
    }

    private String resolveClientIp(HttpServletRequest request) {
        if (request == null) {
            return "unknown";
        }
        String forwardedFor = request.getHeader("X-Forwarded-For");
        if (forwardedFor != null && !forwardedFor.isBlank()) {
            return forwardedFor.split(",")[0].trim();
        }
        String realIp = request.getHeader("X-Real-IP");
        if (realIp != null && !realIp.isBlank()) {
            return realIp.trim();
        }
        return request.getRemoteAddr() != null ? request.getRemoteAddr() : "unknown";
    }

    @Operation(summary = "Lista os aquários pertencentes ao cliente autenticado.")
    @GetMapping("/aquariums")
    public ResponseEntity<List<AquariumResponseDTO>> getAquariums(
            @RequestHeader(value = "X-Portal-Token", required = false) String headerToken,
            @RequestParam(value = "token", required = false) String queryToken
    ) {
        String token = resolveToken(headerToken, queryToken);
        return ResponseEntity.ok(clientPortalService.getAquariums(token));
    }

    @Operation(summary = "Lista as medições de parâmetros da água do aquário do cliente.")
    @GetMapping("/aquariums/{aquariumId}/tests")
    public ResponseEntity<List<WaterParameterTestResponseDTO>> getWaterTests(
            @PathVariable Long aquariumId,
            @RequestHeader(value = "X-Portal-Token", required = false) String headerToken,
            @RequestParam(value = "token", required = false) String queryToken
    ) {
        String token = resolveToken(headerToken, queryToken);
        return ResponseEntity.ok(clientPortalService.getWaterTests(token, aquariumId));
    }

    @Operation(summary = "Lista as anotações do caderno de bordo do aquário do cliente.")
    @GetMapping("/aquariums/{aquariumId}/notes")
    public ResponseEntity<List<AquariumNoteResponseDTO>> getNotes(
            @PathVariable Long aquariumId,
            @RequestHeader(value = "X-Portal-Token", required = false) String headerToken,
            @RequestParam(value = "token", required = false) String queryToken
    ) {
        String token = resolveToken(headerToken, queryToken);
        return ResponseEntity.ok(clientPortalService.getNotes(token, aquariumId));
    }

    @Operation(summary = "Retorna os produtos da vitrine da loja (sem custos, lucros ou dados confidenciais).")
    @GetMapping("/catalog")
    public ResponseEntity<List<ClientCatalogProductDTO>> getCatalogShowcase() {
        return ResponseEntity.ok(clientPortalService.getCatalogShowcase());
    }

    @Operation(summary = "Retorna os itens do catálogo de Pré-pedidos em aberto (sem custos, margens ou dados de fornecedores).")
    @GetMapping("/pre-orders")
    public ResponseEntity<List<ClientPreOrderItemDTO>> getPreOrdersShowcase() {
        return ResponseEntity.ok(clientPortalService.getPreOrdersShowcase());
    }

    @Operation(summary = "Retorna as configurações públicas da loja (descontos à vista e formas de pagamento).")
    @GetMapping("/settings")
    public ResponseEntity<Map<String, String>> getStoreSettings() {
        return ResponseEntity.ok(clientPortalService.getStoreSettings());
    }
}
