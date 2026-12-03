package com.hyvalker.storemanagementapi.controller;

import com.hyvalker.storemanagementapi.dto.DashboardSummaryDTO;
import com.hyvalker.storemanagementapi.dto.ProductSalesRankingDTO;
import com.hyvalker.storemanagementapi.exception.ApiError;
import com.hyvalker.storemanagementapi.service.DashboardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Controller responsável pelos indicadores gerenciais, relatórios e métricas de desempenho da loja.
 */
@Tag(name = "Dashboard", description = "Endpoints de indicadores gerenciais, consolidado financeiro e ranking de vendas.")
@RestController
@RequestMapping("/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private final DashboardService dashboardService;

    /**
     * Retorna o resumo consolidado dos indicadores financeiros e patrimoniais da loja em um intervalo de datas.
     *
     * @param from Data/hora inicial da consulta (formato ISO-8601).
     * @param to   Data/hora final da consulta (formato ISO-8601).
     * @return Consolidado financeiro contendo faturamento, custos, lucro bruto, perdas e valor de estoque.
     */
    @Operation(
            summary = "Obtém resumo financeiro consolidado do dashboard.",
            description = "Calcula a receita total, custo de mercadorias vendidas, margem bruta, perdas registradas e avaliação do estoque no intervalo especificado."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Resumo dos indicadores calculado com sucesso."),
            @ApiResponse(responseCode = "400", description = "Parâmetros de data inválidos ou mal formatados.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Acesso não autorizado para o perfil do operador logado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @GetMapping("/summary")
    public DashboardSummaryDTO getSummary(
            @Parameter(description = "Data e hora inicial do período (ISO-8601).", example = "2026-04-01T00:00:00")
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime from,

            @Parameter(description = "Data e hora final do período (ISO-8601).", example = "2026-04-30T23:59:59")
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime to
    ) {
        return dashboardService.getSummary(from, to);
    }

    /**
     * Retorna a lista dos produtos mais vendidos da loja no intervalo de datas especificado.
     *
     * @param from   Data/hora inicial da consulta (formato ISO-8601).
     * @param to     Data/hora final da consulta (formato ISO-8601).
     * @param limit  Quantidade máxima de produtos no retorno.
     * @param sortBy Critério de ordenação ('quantity' para volume de vendas ou 'revenue' para faturamento).
     * @return Lista ranqueada dos produtos com maior desempenho de vendas.
     */
    @Operation(
            summary = "Lista o ranking dos produtos mais vendidos.",
            description = "Gera a classificação dos itens mais vendidos no período, permitindo ordenar por volume de unidades ou por receita financeira gerada."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Ranking de produtos retornado com sucesso."),
            @ApiResponse(responseCode = "400", description = "Parâmetros de consulta inválidos.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @GetMapping("/top-products")
    public List<ProductSalesRankingDTO> getTopSellingProducts(
            @Parameter(description = "Data e hora inicial do período (ISO-8601).", example = "2026-04-01T00:00:00")
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime from,

            @Parameter(description = "Data e hora final do período (ISO-8601).", example = "2026-04-30T23:59:59")
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime to,

            @Parameter(description = "Limite máximo de itens no ranking.", example = "10")
            @RequestParam
            Integer limit,

            @Parameter(description = "Critério de ordenação: 'quantity' (quantidade vendida) ou 'revenue' (faturamento total gerado).", example = "quantity")
            @RequestParam(required = false, defaultValue = "quantity")
            String sortBy
    ) {
        return dashboardService.getTopSellingProducts(from, to, limit, sortBy);
    }
}
