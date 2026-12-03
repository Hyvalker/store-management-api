package com.hyvalker.storemanagementapi.controller;

import com.hyvalker.storemanagementapi.dto.*;
import com.hyvalker.storemanagementapi.exception.ApiError;
import com.hyvalker.storemanagementapi.service.AquariumService;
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
 * Controller responsável pelo gerenciamento de aquários dos clientes,
 * incluindo testes laboratoriais de parâmetros de água e cadernos de anotações técnicas.
 */
@Tag(name = "Aquariums", description = "Endpoints para gerenciamento de aquários dos clientes, análises de água e caderno de anotações.")
@RestController
@RequestMapping("/aquariums")
public class AquariumController {

    private final AquariumService aquariumService;

    public AquariumController(AquariumService aquariumService) {
        this.aquariumService = aquariumService;
    }

    /**
     * Lista todos os aquários vinculados a um determinado cliente.
     *
     * @param userId Identificador único do cliente.
     * @return Lista de aquários pertencentes ao cliente.
     */
    @Operation(
            summary = "Lista todos os aquários de um cliente específico.",
            description = "Recupera o histórico completo de aquários cadastrados para o cliente informado pelo ID."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Lista de aquários recuperada com sucesso.")
    })
    @GetMapping("/user/{userId}")
    public List<AquariumResponseDTO> findByUserId(
            @Parameter(description = "Identificador único do cliente.", example = "42", required = true)
            @PathVariable Long userId) {
        return aquariumService.findByUserId(userId);
    }

    /**
     * Busca os detalhes cadastrais de um aquário pelo ID.
     *
     * @param id Identificador único do aquário.
     * @return Detalhes do aquário, incluindo contadores de testes e anotações.
     */
    @Operation(
            summary = "Busca detalhes de um aquário pelo ID.",
            description = "Retorna os detalhes completos do aquário, incluindo tipo de bioma, litragem e quantidade de testes realizados."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Aquário encontrado com sucesso."),
            @ApiResponse(responseCode = "404", description = "Aquário não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @GetMapping("/{id}")
    public AquariumResponseDTO findById(
            @Parameter(description = "Identificador único do aquário.", example = "1", required = true)
            @PathVariable Long id) {
        return aquariumService.findById(id);
    }

    /**
     * Cadastra um novo aquário para um cliente.
     *
     * @param request Dados cadastrais do novo aquário.
     * @return Aquário recém-criado com seu respectivo ID.
     */
    @Operation(
            summary = "Cadastra um novo aquário para um cliente.",
            description = "Cria um novo registro de aquário associado a um cliente existente no sistema."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "201", description = "Aquário cadastrado com sucesso."),
            @ApiResponse(responseCode = "400", description = "Dados da requisição inválidos.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Cliente proprietário não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PostMapping
    public ResponseEntity<AquariumResponseDTO> create(@Valid @RequestBody CreateAquariumRequest request) {
        AquariumResponseDTO response = aquariumService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /**
     * Atualiza os dados de um aquário existente.
     *
     * @param id      Identificador único do aquário.
     * @param request Novos dados do aquário.
     * @return Aquário atualizado.
     */
    @Operation(
            summary = "Atualiza os dados de um aquário.",
            description = "Modifica o nome, bioma, litragem ou observações técnicas de um aquário existente."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Aquário atualizado com sucesso."),
            @ApiResponse(responseCode = "400", description = "Dados da requisição inválidos.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Aquário ou cliente não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PutMapping("/{id}")
    public AquariumResponseDTO update(
            @Parameter(description = "Identificador único do aquário a atualizar.", example = "1", required = true)
            @PathVariable Long id,
            @Valid @RequestBody CreateAquariumRequest request) {
        return aquariumService.update(id, request);
    }

    /**
     * Remove um aquário e seus históricos associados.
     *
     * @param id Identificador único do aquário a remover.
     * @return Resposta vazia com status 204 No Content.
     */
    @Operation(
            summary = "Remove um aquário.",
            description = "Exclui permanentemente o aquário informado e suas medições/anotações associadas."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "204", description = "Aquário excluído com sucesso."),
            @ApiResponse(responseCode = "404", description = "Aquário não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @Parameter(description = "Identificador único do aquário a excluir.", example = "1", required = true)
            @PathVariable Long id) {
        aquariumService.delete(id);
        return ResponseEntity.noContent().build();
    }

    // --- Parâmetros e Testes da Água ---

    /**
     * Lista todas as medições de parâmetros físico-químicos da água de um determinado aquário.
     *
     * @param id Identificador único do aquário.
     * @return Lista cronológica decrescente dos testes realizados.
     */
    @Operation(
            summary = "Lista todas as medições de parâmetros de um aquário.",
            description = "Retorna a relação completa de análises da água (pH, amônia, nitrito, nitrato, cálcio, magnésio, etc.) do aquário."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Medições listadas com sucesso."),
            @ApiResponse(responseCode = "404", description = "Aquário não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @GetMapping("/{id}/tests")
    public List<WaterParameterTestResponseDTO> findTestsByAquariumId(
            @Parameter(description = "Identificador único do aquário.", example = "1", required = true)
            @PathVariable Long id) {
        return aquariumService.findTestsByAquariumId(id);
    }

    /**
     * Registra uma nova medição de parâmetros de água para um aquário.
     *
     * @param id      Identificador único do aquário.
     * @param request Dados da análise de parâmetros.
     * @return Medição registrada com status 201 Created.
     */
    @Operation(
            summary = "Registra uma nova medição de parâmetros de água para um aquário.",
            description = "Insere novos valores químicos aferidos na água do aquário com diagnóstico e recomendações técnicas."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "201", description = "Medição registrada com sucesso."),
            @ApiResponse(responseCode = "400", description = "Valores de parâmetros inválidos ou negativos.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Aquário não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PostMapping("/{id}/tests")
    public ResponseEntity<WaterParameterTestResponseDTO> createTest(
            @Parameter(description = "Identificador único do aquário associado.", example = "1", required = true)
            @PathVariable Long id,
            @Valid @RequestBody CreateWaterParameterTestRequest request) {
        request.setAquariumId(id);
        WaterParameterTestResponseDTO response = aquariumService.createTest(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /**
     * Atualiza uma medição de parâmetros de água previamente cadastrada.
     *
     * @param testId  Identificador único da medição.
     * @param request Novos valores da análise química.
     * @return Medição atualizada.
     */
    @Operation(
            summary = "Atualiza uma medição de parâmetros existente.",
            description = "Corrige ou complementa dados químicos e parecer técnico de uma análise previamente salva."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Medição atualizada com sucesso."),
            @ApiResponse(responseCode = "400", description = "Dados do teste inválidos.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Medição não encontrada.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PutMapping("/tests/{testId}")
    public WaterParameterTestResponseDTO updateTest(
            @Parameter(description = "Identificador único da medição a atualizar.", example = "101", required = true)
            @PathVariable Long testId,
            @Valid @RequestBody CreateWaterParameterTestRequest request) {
        return aquariumService.updateTest(testId, request);
    }

    /**
     * Remove uma medição de parâmetros de água.
     *
     * @param testId Identificador único da medição a ser removida.
     * @return Resposta vazia com status 204 No Content.
     */
    @Operation(
            summary = "Remove uma medição de parâmetros.",
            description = "Exclui permanentemente o registro de medição química do sistema."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "204", description = "Medição excluída com sucesso."),
            @ApiResponse(responseCode = "404", description = "Medição não encontrada.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @DeleteMapping("/tests/{testId}")
    public ResponseEntity<Void> deleteTest(
            @Parameter(description = "Identificador único da medição a excluir.", example = "101", required = true)
            @PathVariable Long testId) {
        aquariumService.deleteTest(testId);
        return ResponseEntity.noContent().build();
    }

    // --- Caderno de Anotações Gerais do Aquário ---

    /**
     * Lista o histórico de anotações no caderno de bordo de um aquário.
     *
     * @param id Identificador único do aquário.
     * @return Lista das anotações em ordem cronológica decrescente.
     */
    @Operation(
            summary = "Lista o histórico de anotações gerais de um aquário.",
            description = "Retorna todas as anotações do caderno de bordo (trocas de água, dosagens, manutenções) do aquário."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Anotações recuperadas com sucesso."),
            @ApiResponse(responseCode = "404", description = "Aquário não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @GetMapping("/{id}/notes")
    public List<AquariumNoteResponseDTO> findNotesByAquariumId(
            @Parameter(description = "Identificador único do aquário.", example = "1", required = true)
            @PathVariable Long id) {
        return aquariumService.findNotesByAquariumId(id);
    }

    /**
     * Registra uma nova anotação no caderno de bordo do aquário.
     *
     * @param id      Identificador único do aquário.
     * @param request Dados da nova anotação.
     * @return Anotação cadastrada com status 201 Created.
     */
    @Operation(
            summary = "Registra uma nova anotação geral para o aquário.",
            description = "Salva uma nova observação ou procedimento de manutenção no histórico técnico do aquário."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "201", description = "Anotação registrada com sucesso."),
            @ApiResponse(responseCode = "400", description = "Conteúdo da anotação inválido ou vazio.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Aquário não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PostMapping("/{id}/notes")
    public ResponseEntity<AquariumNoteResponseDTO> createNote(
            @Parameter(description = "Identificador único do aquário associado.", example = "1", required = true)
            @PathVariable Long id,
            @Valid @RequestBody CreateAquariumNoteRequest request) {
        request.setAquariumId(id);
        AquariumNoteResponseDTO response = aquariumService.createNote(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /**
     * Atualiza uma anotação existente do caderno de bordo.
     *
     * @param noteId  Identificador único da anotação.
     * @param request Novos dados da anotação.
     * @return Anotação atualizada.
     */
    @Operation(
            summary = "Atualiza uma anotação geral do aquário.",
            description = "Permite editar o título, texto ou data de uma anotação previamente registrada."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Anotação atualizada com sucesso."),
            @ApiResponse(responseCode = "400", description = "Dados da anotação inválidos.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Anotação não encontrada.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PutMapping("/notes/{noteId}")
    public AquariumNoteResponseDTO updateNote(
            @Parameter(description = "Identificador único da anotação a atualizar.", example = "10", required = true)
            @PathVariable Long noteId,
            @Valid @RequestBody CreateAquariumNoteRequest request) {
        return aquariumService.updateNote(noteId, request);
    }

    /**
     * Remove uma anotação do caderno de bordo do aquário.
     *
     * @param noteId Identificador único da anotação a ser excluída.
     * @return Resposta vazia com status 204 No Content.
     */
    @Operation(
            summary = "Remove uma anotação geral do aquário.",
            description = "Exclui permanentemente o registro de anotação do caderno de bordo."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "204", description = "Anotação excluída com sucesso."),
            @ApiResponse(responseCode = "404", description = "Anotação não encontrada.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @DeleteMapping("/notes/{noteId}")
    public ResponseEntity<Void> deleteNote(
            @Parameter(description = "Identificador único da anotação a excluir.", example = "10", required = true)
            @PathVariable Long noteId) {
        aquariumService.deleteNote(noteId);
        return ResponseEntity.noContent().build();
    }
}
