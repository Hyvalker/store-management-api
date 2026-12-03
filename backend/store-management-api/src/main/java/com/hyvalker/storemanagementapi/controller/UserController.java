package com.hyvalker.storemanagementapi.controller;

import com.hyvalker.storemanagementapi.dto.CreateUserRequest;
import com.hyvalker.storemanagementapi.dto.UserResponseDTO;
import com.hyvalker.storemanagementapi.exception.ApiError;
import com.hyvalker.storemanagementapi.exception.UserNotFoundException;
import com.hyvalker.storemanagementapi.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Controller responsável pelo gerenciamento de clientes da loja,
 * cadastro de contato, histórico e ativação/desativação lógica de contas.
 */
@Tag(name = "Users", description = "Endpoints para gerenciamento de clientes cadastrados da loja.")
@RestController
@RequestMapping("/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    /**
     * Cadastra um novo cliente no sistema.
     *
     * @param request Dados do cliente (nome, e-mail, telefone, endereço).
     * @return Cliente cadastrado com status 201 Created.
     */
    @Operation(
            summary = "Cadastra um novo cliente.",
            description = "Registra um novo cliente na base com validação de dados de contato e e-mail único."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "201", description = "Cliente cadastrado com sucesso."),
            @ApiResponse(responseCode = "400", description = "Dados inválidos na requisição (ex: formato de e-mail incorreto).",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "409", description = "Já existe um cliente cadastrado com este e-mail.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PostMapping
    public ResponseEntity<UserResponseDTO> createUser(@Valid @RequestBody CreateUserRequest request) {
        UserResponseDTO response = userService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /**
     * Lista todos os clientes cadastrados, com opção de incluir clientes desativados.
     *
     * @param includeInactive Se true, inclui clientes com status inativo no retorno.
     * @return Lista de clientes.
     */
    @Operation(
            summary = "Lista os clientes cadastrados.",
            description = "Retorna todos os clientes ativos por padrão, ou inclui os inativos caso includeInactive=true."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Clientes listados com sucesso.")
    })
    @GetMapping
    public List<UserResponseDTO> findAll(
            @Parameter(description = "Define se os clientes desativados devem ser incluídos na lista.", example = "false")
            @RequestParam(required = false, defaultValue = "false") boolean includeInactive) {
        return userService.findAll(includeInactive);
    }

    /**
     * Encontra um cliente pelo seu identificador único.
     *
     * @param id Identificador do cliente.
     * @return Dados cadastrais do cliente.
     */
    @Operation(
            summary = "Encontra um cliente pelo ID.",
            description = "Retorna os detalhes de cadastro do cliente a partir do seu ID numérico."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Cliente encontrado com sucesso."),
            @ApiResponse(responseCode = "404", description = "Cliente não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @GetMapping("/{id}")
    public ResponseEntity<UserResponseDTO> findById(
            @Parameter(description = "Identificador único do cliente.", example = "1", required = true)
            @PathVariable Long id) {
        UserResponseDTO response = userService.findById(id)
                .orElseThrow(() -> new UserNotFoundException("Usuário não encontrado."));

        return ResponseEntity.ok(response);
    }

    /**
     * Atualiza os dados de contato e endereço de um cliente existente.
     *
     * @param id      Identificador único do cliente.
     * @param request Novos dados do cliente.
     * @return Cliente atualizado.
     */
    @Operation(
            summary = "Atualiza os dados de um cliente já cadastrado.",
            description = "Permite alterar nome, e-mail, telefone e endereço de um cliente existente."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Cliente atualizado com sucesso."),
            @ApiResponse(responseCode = "400", description = "Dados inválidos na requisição.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Cliente não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "409", description = "E-mail já utilizado por outro cliente.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PutMapping("/{id}")
    public ResponseEntity<UserResponseDTO> updateUser(
            @Parameter(description = "Identificador único do cliente a atualizar.", example = "1", required = true)
            @PathVariable Long id,
            @Valid @RequestBody CreateUserRequest request) {
        UserResponseDTO response = userService.update(id, request)
                .orElseThrow(() -> new UserNotFoundException("Usuário não encontrado."));

        return ResponseEntity.ok(response);
    }

    /**
     * Desativa logicamente um cliente do sistema.
     *
     * @param id Identificador único do cliente a ser desativado.
     * @return Resposta vazia com status 204 No Content.
     */
    @Operation(
            summary = "Desativa um cliente do sistema.",
            description = "Realiza exclusão lógica do cliente preservando seus pedidos e histórico de aquários."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "204", description = "Cliente desativado com sucesso."),
            @ApiResponse(responseCode = "404", description = "Cliente não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deactivateUser(
            @Parameter(description = "Identificador único do cliente a desativar.", example = "1", required = true)
            @PathVariable Long id) {
        userService.deactivateUser(id);
        return ResponseEntity.noContent().build();
    }

    /**
     * Reativa um cliente que se encontrava previamente desativado.
     *
     * @param id Identificador único do cliente a ser reativado.
     * @return Dados do cliente com status ativo restaurado.
     */
    @Operation(
            summary = "Reativa um cliente desativado.",
            description = "Restaura o status ativo de um cliente para novos atendimentos e pedidos."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Cliente reativado com sucesso."),
            @ApiResponse(responseCode = "400", description = "Cliente já está ativo no sistema.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Cliente não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PatchMapping("/{id}/reactivate")
    public ResponseEntity<UserResponseDTO> reactivateUser(
            @Parameter(description = "Identificador único do cliente a reativar.", example = "1", required = true)
            @PathVariable Long id) {
        return ResponseEntity.ok(userService.reactivateUser(id));
    }
}
