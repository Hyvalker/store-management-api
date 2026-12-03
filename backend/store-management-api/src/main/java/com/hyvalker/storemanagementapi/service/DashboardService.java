package com.hyvalker.storemanagementapi.service;

import com.hyvalker.storemanagementapi.dto.DashboardSummaryDTO;
import com.hyvalker.storemanagementapi.dto.ProductSalesRankingDTO;
import com.hyvalker.storemanagementapi.repository.OrderRepository;
import com.hyvalker.storemanagementapi.repository.ProductRepository;
import com.hyvalker.storemanagementapi.repository.StockMovementRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Serviço responsável pelo cálculo e agregação dos indicadores do painel gerencial (Dashboard),
 * consolidando receita líquida de vendas, CMV (custo de mercadorias vendidas), margens brutas,
 * perdas de inventário e avaliação patrimonial do estoque físico.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DashboardService {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final StockMovementRepository stockMovementRepository;

    /**
     * Calcula o resumo financeiro dos indicadores da loja no intervalo de datas solicitado.
     *
     * @param from Data e hora inicial do período de apuração.
     * @param to   Data e hora final do período de apuração.
     * @return DTO com faturamento, custo de vendas, lucro bruto, perdas e valor de estoque.
     */
    public DashboardSummaryDTO getSummary(
            LocalDateTime from,
            LocalDateTime to
    ) {
        BigDecimal revenue =
                orderRepository.calculatedRevenue(from, to);

        BigDecimal salesCost =
                orderRepository.calculateSaleCost(from, to);

        BigDecimal lossCost =
                stockMovementRepository.calculateLossCost(from, to);
        BigDecimal lossSalesValue =
                stockMovementRepository.calculateLossSalesValue(from, to);
        DashboardSummaryDTO response = new DashboardSummaryDTO();

        response.setRevenue(revenue);
        response.setSalesCost(salesCost);
        response.setGrossProfit(revenue.subtract(salesCost));
        response.setLossCost(lossCost);
        response.setLossSalesValue(lossSalesValue);
        response.setInventoryCostValue(productRepository.calculateInventoryCostValue());
        response.setInventorySaleValue(productRepository.calculateInventorySaleValue());

        return response;
    }

    /**
     * Gera o ranking dos produtos mais relevantes em vendas no intervalo informado.
     *
     * @param from   Data e hora inicial.
     * @param to     Data e hora final.
     * @param limit  Quantidade máxima de itens a retornar (1 a 100).
     * @param sortBy Critério de ordenação ('revenue' para faturamento ou 'quantity' para volume de unidades).
     * @return Lista ranqueada de produtos.
     * @throws IllegalArgumentException Se o limit for menor ou igual a zero ou superior a 100.
     */
    public List<ProductSalesRankingDTO> getTopSellingProducts(
            LocalDateTime from,
            LocalDateTime to,
            Integer limit,
            String sortBy
    ) {
        if (limit <= 0) {
            throw new IllegalArgumentException(
                    "O limite deve ser maior que zero."
            );
        }

        if (limit > 100) {
            throw new IllegalArgumentException(
                    "O limite não pode ser maior do que 100."
            );
        }

        Pageable pageable = PageRequest.of(0, limit);
        if ("revenue".equalsIgnoreCase(sortBy)) {
            return orderRepository.findTopRevenueProducts(from, to, pageable);
        } else {
            return orderRepository.findTopSellingProducts(from, to, pageable);
        }
    }
}
