package com.hyvalker.storemanagementapi.controller;

import com.hyvalker.storemanagementapi.dto.CreateInboundShipmentRequest;
import com.hyvalker.storemanagementapi.dto.InboundShipmentResponseDTO;
import com.hyvalker.storemanagementapi.exception.ApiError;
import com.hyvalker.storemanagementapi.model.InboundShipmentStatus;
import com.hyvalker.storemanagementapi.service.InboundShipmentService;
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
 * Controller responsável pelo gerenciamento de Remessas de Entrada (Compras em Lote),
 * rateio pró-rata de custos extras (frete, isopor, taxas) e efetivação com Custo Médio Ponderado (CMP).
 */
@Tag(name = "Inbound Shipments", description = "Endpoints para gerenciamento de remessas de entrada de estoque em lote com rateio e CMP.")
@RestController
@RequestMapping("/inbound-shipments")
@RequiredArgsConstructor
public class InboundShipmentController {

    private final InboundShipmentService shipmentService;

    @Operation(
            summary = "Lista as remessas de entrada cadastradas.",
            description = "Permite filtrar opcionalmente por status (PENDING ou COMPLETED) e por fornecedor."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Remessas listadas com sucesso.")
    })
    @GetMapping
    public List<InboundShipmentResponseDTO> findAll(
            @Parameter(description = "Filtrar por status da remessa.")
            @RequestParam(required = false) InboundShipmentStatus status,
            @Parameter(description = "Filtrar por ID do fornecedor.")
            @RequestParam(required = false) Long supplierId
    ) {
        return shipmentService.findAll(status, supplierId);
    }

    @Operation(summary = "Busca os detalhes completos de uma remessa de entrada pelo ID.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Remessa encontrada."),
            @ApiResponse(responseCode = "404", description = "Remessa não encontrada.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @GetMapping("/{id}")
    public ResponseEntity<InboundShipmentResponseDTO> findById(@PathVariable Long id) {
        return ResponseEntity.ok(shipmentService.findById(id));
    }

    @Operation(
            summary = "Cria uma nova remessa de entrada (em status PENDING).",
            description = "Calcula automaticamente o valor total dos produtos, o valor total da remessa e o Custo Unitário Efetivo de cada item via rateio pró-rata ao valor."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "201", description = "Remessa criada com sucesso."),
            @ApiResponse(responseCode = "400", description = "Dados inválidos na remessa.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Fornecedor ou produto não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PostMapping
    public ResponseEntity<InboundShipmentResponseDTO> create(@Valid @RequestBody CreateInboundShipmentRequest request) {
        InboundShipmentResponseDTO created = shipmentService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @Operation(
            summary = "Atualiza uma remessa de entrada pendente.",
            description = "Recalcula os totais e o rateio pró-rata dos itens. Remessas já concluídas não podem ser alteradas."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Remessa atualizada com sucesso."),
            @ApiResponse(responseCode = "400", description = "Dados inválidos.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Remessa, fornecedor ou produto não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "409", description = "Remessa já foi concluída e não pode ser alterada.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PutMapping("/{id}")
    public ResponseEntity<InboundShipmentResponseDTO> update(
            @PathVariable Long id,
            @Valid @RequestBody CreateInboundShipmentRequest request
    ) {
        return ResponseEntity.ok(shipmentService.update(id, request));
    }

    @Operation(
            summary = "Conclui (efetiva) uma remessa pendente no estoque.",
            description = "Soma as quantidades ao estoque atual de cada produto, recalcula o Preço de Custo por Custo Médio Ponderado (CMP), atualiza o preço de venda quando sugerido e gera movimentações ENTRY em StockMovement."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Remessa concluída e estoque atualizado com sucesso."),
            @ApiResponse(responseCode = "404", description = "Remessa ou produto não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "409", description = "Remessa já foi concluída anteriormente.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PostMapping("/{id}/complete")
    public ResponseEntity<InboundShipmentResponseDTO> complete(@PathVariable Long id) {
        return ResponseEntity.ok(shipmentService.complete(id));
    }

    @Operation(summary = "Exclui uma remessa de entrada ainda pendente.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "204", description = "Remessa excluída com sucesso."),
            @ApiResponse(responseCode = "404", description = "Remessa não encontrada.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "409", description = "Remessa já concluída não pode ser excluída.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        shipmentService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
