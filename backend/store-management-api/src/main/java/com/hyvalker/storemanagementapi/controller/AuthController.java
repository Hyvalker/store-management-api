package com.hyvalker.storemanagementapi.controller;

import com.hyvalker.storemanagementapi.dto.ChangePasswordRequest;
import com.hyvalker.storemanagementapi.dto.LoginRequest;
import com.hyvalker.storemanagementapi.dto.LoginResponseDTO;
import com.hyvalker.storemanagementapi.dto.OperatorResponseDTO;
import com.hyvalker.storemanagementapi.exception.ApiError;
import com.hyvalker.storemanagementapi.model.Operator;
import com.hyvalker.storemanagementapi.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/**
 * Controller responsável pela autenticação de operadores, emissão de tokens JWT,
 * verificação de sessão ativa e autoatendimento de alteração de senha.
 */
@Tag(name = "Auth", description = "Endpoints para autenticação, login JWT e gestão da conta do operador conectado.")
@RequiredArgsConstructor
@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;

    /**
     * Autentica um operador do sistema através de usuário e senha, retornando o token JWT.
     *
     * @param request Credenciais de acesso do operador (usuário e senha).
     * @return Token JWT assinado e dados resumidos do operador.
     */
    @Operation(
            summary = "Autentica um operador e retorna um token JWT.",
            description = "Valida as credenciais, verifica se a conta está ativa e emite o token Bearer para as próximas requisições."
    )
    @SecurityRequirements // rota pública: remove o cadeado no Swagger
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Login realizado com sucesso e token emitido."),
            @ApiResponse(responseCode = "401", description = "Usuário ou senha inválidos, ou operador desativado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PostMapping("/login")
    public ResponseEntity<LoginResponseDTO> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    /**
     * Retorna os dados cadastrais e permissões do operador atualmente logado no sistema.
     *
     * @param current Operador autenticado injetado automaticamente pelo contexto de segurança.
     * @return Perfil público do operador conectado.
     */
    @Operation(
            summary = "Retorna os dados do operador autenticado.",
            description = "Informa quem está logado a partir do token JWT passado no header Authorization."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Dados do operador autenticado retornados com sucesso."),
            @ApiResponse(responseCode = "401", description = "Token JWT ausente, expirado ou inválido.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @GetMapping("/me")
    public ResponseEntity<OperatorResponseDTO> me(@AuthenticationPrincipal Operator current) {
        return ResponseEntity.ok(authService.me(current));
    }

    /**
     * Altera a senha de acesso do próprio operador autenticado.
     *
     * @param current Operador autenticado.
     * @param request Dados contendo a senha atual e a nova senha desejada.
     * @return Resposta vazia com status 204 No Content.
     */
    @Operation(
            summary = "Altera a senha do próprio operador autenticado.",
            description = "Permite que o operador conectado troque sua própria senha após validação da senha atual."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "204", description = "Senha alterada com sucesso."),
            @ApiResponse(responseCode = "400", description = "Nova senha não atende aos requisitos mínimos de tamanho.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "409", description = "Senha atual incorreta ou nova senha igual à atual.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PatchMapping("/me/password")
    public ResponseEntity<Void> changePassword(@AuthenticationPrincipal Operator current,
                                               @Valid @RequestBody ChangePasswordRequest request) {
        authService.changeOwnPassword(current, request);
        return ResponseEntity.noContent().build();
    }
}
