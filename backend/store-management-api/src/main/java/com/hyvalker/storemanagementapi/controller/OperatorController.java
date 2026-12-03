package com.hyvalker.storemanagementapi.controller;

import com.hyvalker.storemanagementapi.dto.CreateOperatorRequest;
import com.hyvalker.storemanagementapi.dto.OperatorResponseDTO;
import com.hyvalker.storemanagementapi.dto.ResetPasswordRequest;
import com.hyvalker.storemanagementapi.dto.UpdateOperatorRequest;
import com.hyvalker.storemanagementapi.exception.ApiError;
import com.hyvalker.storemanagementapi.model.Operator;
import com.hyvalker.storemanagementapi.service.OperatorService;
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
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Controller responsável pela gestão e cadastro dos operadores/usuários do sistema.
 * <p>
 * O acesso a estas rotas é restrito a operadores com papel {@code ADMIN} ou {@code SUPER_ADMIN}.
 */
@Tag(name = "Operators", description = "Endpoints para gestão de operadores e usuários do sistema (exclusivo para ADMIN).")
@RequiredArgsConstructor
@RestController
@RequestMapping("/operators")
public class OperatorController {

    private final OperatorService operatorService;

    /**
     * Lista todos os operadores cadastrados no sistema, incluindo contas ativas e inativas.
     *
     * @return Lista de operadores sem expor hashes de senha.
     */
    @Operation(
            summary = "Lista todos os operadores (ativos e inativos).",
            description = "Retorna a relação completa da equipe com papéis de acesso e status de ativação."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Operadores listados com sucesso."),
            @ApiResponse(responseCode = "403", description = "Apenas administradores podem visualizar outros operadores.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @GetMapping
    public List<OperatorResponseDTO> findAll() {
        return operatorService.findAll();
    }

    /**
     * Cadastra um novo operador com login e senha inicial criptografada em BCrypt.
     *
     * @param request Dados do operador (nome, login, senha e papel).
     * @param current Operador autenticado que está realizando o cadastro.
     * @return Operador cadastrado com status 201 Created.
     */
    @Operation(
            summary = "Cadastra um novo operador.",
            description = "Cria uma nova conta de acesso para um membro da equipe com validação de login exclusivo."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "201", description = "Operador cadastrado com sucesso."),
            @ApiResponse(responseCode = "400", description = "Dados inválidos na requisição.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Apenas administradores podem cadastrar operadores.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "409", description = "Nome de usuário (login) já em uso por outro operador.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PostMapping
    public ResponseEntity<OperatorResponseDTO> create(@Valid @RequestBody CreateOperatorRequest request,
                                                      @AuthenticationPrincipal Operator current) {
        return ResponseEntity.status(HttpStatus.CREATED).body(operatorService.create(request, current));
    }

    /**
     * Atualiza o nome, papel de permissão e status de ativação de um operador.
     *
     * @param id      Identificador único do operador.
     * @param request Novos dados cadastrais do operador.
     * @param current Operador autenticado.
     * @return Operador atualizado.
     */
    @Operation(
            summary = "Atualiza nome, papel e status de um operador.",
            description = "Permite modificar permissões e ativar/desativar contas, com proteção para não desativar a própria conta ou o último admin."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Operador atualizado com sucesso."),
            @ApiResponse(responseCode = "400", description = "Dados da requisição inválidos.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Apenas administradores podem alterar operadores.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Operador não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "409", description = "A operação removeria o último administrador ativo ou desativaria o próprio usuário logado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PutMapping("/{id}")
    public ResponseEntity<OperatorResponseDTO> update(
            @Parameter(description = "Identificador único do operador.", example = "2", required = true)
            @PathVariable Long id,
            @Valid @RequestBody UpdateOperatorRequest request,
            @AuthenticationPrincipal Operator current) {
        return ResponseEntity.ok(operatorService.update(id, request, current));
    }

    /**
     * Redefine administrativamente a senha de um operador do sistema.
     *
     * @param id      Identificador único do operador cuja senha será redefinida.
     * @param request Objeto contendo a nova senha.
     * @param current Operador autenticado que está realizando o reset.
     * @return Resposta vazia com status 204 No Content.
     */
    @Operation(
            summary = "Redefine a senha de um operador.",
            description = "Permite que um administrador redefina a senha de acesso de outro operador caso este tenha esquecido suas credenciais."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "204", description = "Senha redefinida com sucesso."),
            @ApiResponse(responseCode = "400", description = "Nova senha não atende aos requisitos mínimos.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Apenas administradores podem redefinir senhas de terceiros.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Operador não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PatchMapping("/{id}/password")
    public ResponseEntity<Void> resetPassword(
            @Parameter(description = "Identificador único do operador cuja senha será redefinida.", example = "2", required = true)
            @PathVariable Long id,
            @Valid @RequestBody ResetPasswordRequest request,
            @AuthenticationPrincipal Operator current) {
        operatorService.resetPassword(id, request, current);
        return ResponseEntity.noContent().build();
    }

    /**
     * Desativa um operador, revogando seu acesso ao sistema.
     *
     * @param id      Identificador único do operador a ser desativado.
     * @param current Operador autenticado.
     * @return Resposta vazia com status 204 No Content.
     */
    @Operation(
            summary = "Desativa um operador (ele perde o acesso imediatamente).",
            description = "Revoga o acesso do operador mantendo o histórico de auditoria intacto."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "204", description = "Operador desativado com sucesso."),
            @ApiResponse(responseCode = "403", description = "Apenas administradores podem desativar operadores.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Operador não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "409", description = "Não é permitido desativar o próprio usuário logado ou o último admin ativo.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deactivate(
            @Parameter(description = "Identificador único do operador a ser desativado.", example = "2", required = true)
            @PathVariable Long id,
            @AuthenticationPrincipal Operator current) {
        operatorService.deactivate(id, current);
        return ResponseEntity.noContent().build();
    }
}
