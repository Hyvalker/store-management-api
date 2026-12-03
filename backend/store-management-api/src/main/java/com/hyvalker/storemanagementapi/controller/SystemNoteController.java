package com.hyvalker.storemanagementapi.controller;

import com.hyvalker.storemanagementapi.dto.CreateSystemNoteDTO;
import com.hyvalker.storemanagementapi.dto.SystemNoteResponseDTO;
import com.hyvalker.storemanagementapi.exception.ApiError;
import com.hyvalker.storemanagementapi.model.NoteStatus;
import com.hyvalker.storemanagementapi.model.NoteType;
import com.hyvalker.storemanagementapi.service.SystemNoteService;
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
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Controller responsável pelas anotações de equipe, apontamentos internos, sugestões de catálogo
 * e solicitações de foto oficial de novos animais/produtos.
 */
@Tag(name = "System Notes", description = "Endpoints para anotações internas, sugestões de compras e solicitações de foto.")
@RestController
@RequestMapping("/system-notes")
public class SystemNoteController {

    private final SystemNoteService systemNoteService;

    public SystemNoteController(SystemNoteService systemNoteService) {
        this.systemNoteService = systemNoteService;
    }

    /**
     * Lista todas as anotações do sistema com filtros opcionais por status e por tipo.
     *
     * @param status Status opcional para filtragem (PENDING ou RESOLVED).
     * @param type   Tipo opcional de anotação (MISSING_PHOTO, SUGGESTION, BUG_REPORT, GENERAL).
     * @return Lista de anotações registradas.
     */
    @Operation(
            summary = "Lista todas as anotações do sistema com filtros opcionais.",
            description = "Recupera as anotações da equipe, com filtros opcionais por status (PENDING/RESOLVED) e por categoria."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Anotações listadas com sucesso.")
    })
    @GetMapping
    public ResponseEntity<List<SystemNoteResponseDTO>> listNotes(
            @Parameter(description = "Status da anotação para filtro (PENDING ou RESOLVED).", example = "PENDING")
            @RequestParam(required = false) NoteStatus status,

            @Parameter(description = "Tipo da anotação para filtro (MISSING_PHOTO, SUGGESTION, BUG_REPORT, GENERAL).", example = "MISSING_PHOTO")
            @RequestParam(required = false) NoteType type
    ) {
        return ResponseEntity.ok(systemNoteService.listNotes(status, type));
    }

    /**
     * Retorna a contagem total de anotações pendentes que exigem atenção da equipe/administração.
     *
     * @return Mapa contendo a chave 'count' com o total pendente.
     */
    @Operation(
            summary = "Retorna a contagem de anotações pendentes.",
            description = "Informa a quantidade de anotações e pedidos de foto que continuam em aberto (útil para badges de alerta na interface)."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Contagem retornada com sucesso.")
    })
    @GetMapping("/pending-count")
    public ResponseEntity<Map<String, Long>> getPendingCount() {
        return ResponseEntity.ok(Map.of("count", systemNoteService.getPendingCount()));
    }

    /**
     * Cria uma nova anotação, sugestão ou solicitação de foto oficial no sistema.
     *
     * @param dto            Dados da nova anotação.
     * @param authentication Dados do operador autenticado para auditoria de autoria.
     * @return Anotação criada com status 201 Created.
     */
    @Operation(
            summary = "Cria uma nova anotação, sugestão ou solicitação de foto.",
            description = "Registra um novo apontamento com autoria associada automaticamente ao operador conectado."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "201", description = "Anotação criada com sucesso."),
            @ApiResponse(responseCode = "400", description = "Dados da anotação inválidos.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PostMapping
    public ResponseEntity<SystemNoteResponseDTO> createNote(
            @Valid @RequestBody CreateSystemNoteDTO dto,
            Authentication authentication
    ) {
        String authName = authentication != null ? authentication.getName() : null;
        SystemNoteResponseDTO created = systemNoteService.createNote(dto, authName);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    /**
     * Marca uma anotação pendente como resolvida.
     *
     * @param id             Identificador único da anotação.
     * @param authentication Dados do operador autenticado que realizou a resolução.
     * @return Anotação com status RESOLVED.
     */
    @Operation(
            summary = "Marca uma anotação como resolvida.",
            description = "Muda o status da anotação para RESOLVED, auditando data/hora e o operador responsável pelo encerramento."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Anotação resolvida com sucesso."),
            @ApiResponse(responseCode = "404", description = "Anotação não encontrada.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PatchMapping("/{id}/resolve")
    public ResponseEntity<SystemNoteResponseDTO> resolveNote(
            @Parameter(description = "Identificador único da anotação.", example = "7", required = true)
            @PathVariable Long id,
            Authentication authentication
    ) {
        String authName = authentication != null ? authentication.getName() : null;
        return ResponseEntity.ok(systemNoteService.resolveNote(id, authName));
    }

    /**
     * Reabre uma anotação resolvida para o estado pendente.
     *
     * @param id Identificador único da anotação.
     * @return Anotação reaberta com status PENDING.
     */
    @Operation(
            summary = "Reabre uma anotação resolvida para pendente.",
            description = "Restaura o status da anotação para PENDING caso a pendência continue requerendo ação."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Anotação reaberta com sucesso."),
            @ApiResponse(responseCode = "404", description = "Anotação não encontrada.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PatchMapping("/{id}/reopen")
    public ResponseEntity<SystemNoteResponseDTO> reopenNote(
            @Parameter(description = "Identificador único da anotação.", example = "7", required = true)
            @PathVariable Long id) {
        return ResponseEntity.ok(systemNoteService.reopenNote(id));
    }

    /**
     * Remove uma anotação do sistema.
     *
     * @param id Identificador único da anotação a ser excluída.
     * @return Resposta vazia com status 204 No Content.
     */
    @Operation(
            summary = "Remove uma anotação.",
            description = "Exclui permanentemente o registro de anotação do sistema."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "204", description = "Anotação removida com sucesso."),
            @ApiResponse(responseCode = "404", description = "Anotação não encontrada.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteNote(
            @Parameter(description = "Identificador único da anotação a excluir.", example = "7", required = true)
            @PathVariable Long id) {
        systemNoteService.deleteNote(id);
        return ResponseEntity.noContent().build();
    }
}
