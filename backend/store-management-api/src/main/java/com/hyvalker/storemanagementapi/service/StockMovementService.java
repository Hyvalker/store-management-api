package com.hyvalker.storemanagementapi.service;

import com.hyvalker.storemanagementapi.dto.StockLossResponseDTO;
import com.hyvalker.storemanagementapi.model.Product;
import com.hyvalker.storemanagementapi.model.StockMovement;
import com.hyvalker.storemanagementapi.model.StockMovementType;
import com.hyvalker.storemanagementapi.repository.StockMovementRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Serviço responsável pela auditoria e registro histórico de movimentações físicas de estoque
 * (entradas por compra, saídas por venda, perdas/descartes e estornos de devolução).
 */
@Service
@RequiredArgsConstructor
public class StockMovementService {

    private final StockMovementRepository stockMovementRepository;

    /**
     * Registra uma movimentação de entrada/reposição física com foto contábil dos custos e preços vigentes.
     *
     * @param product      Produto que recebeu a entrada.
     * @param quantity     Quantidade inserida no estoque.
     * @param costPrice    Custo unitário praticado na compra.
     * @param salePrice    Preço de venda vigente.
     * @param profitMargin Markup sobre o custo.
     * @return Registro salvo de StockMovement.
     */
    public StockMovement createEntry(
            Product product,
            Integer quantity,
            BigDecimal costPrice,
            BigDecimal salePrice,
            BigDecimal profitMargin
    ) {
        return createEntry(product, quantity, costPrice, salePrice, profitMargin, null);
    }

    /**
     * Registra uma movimentação de entrada/reposição física com motivo/origem de auditoria (ex: remessa de fornecedor).
     *
     * @param product      Produto que recebeu a entrada.
     * @param quantity     Quantidade inserida no estoque.
     * @param costPrice    Custo unitário efetivo praticado na compra.
     * @param salePrice    Preço de venda vigente.
     * @param profitMargin Markup sobre o custo.
     * @param reason       Descrição/origem da entrada (ex: Remessa #12 - AquaImports).
     * @return Registro salvo de StockMovement.
     */
    public StockMovement createEntry(
            Product product,
            Integer quantity,
            BigDecimal costPrice,
            BigDecimal salePrice,
            BigDecimal profitMargin,
            String reason
    ) {
        StockMovement movement = new StockMovement();

        movement.setProduct(product);
        movement.setQuantity(quantity);
        movement.setType(StockMovementType.ENTRY);
        movement.setCostPrice(costPrice);
        movement.setSalePrice(salePrice);
        movement.setProfitMargin(profitMargin);
        movement.setReason(reason);
        movement.setCreatedAt(LocalDateTime.now());

        return stockMovementRepository.save(movement);
    }

    /**
     * Registra uma movimentação genérica de estoque (venda ou devolução), capturando o snapshot de valores do item.
     *
     * @param product  Produto movimentado.
     * @param quantity Quantidade transacionada.
     * @param type     Tipo da movimentação (SALE, RETURN, etc.).
     * @return Registro salvo de StockMovement.
     */
    public StockMovement createMovement(
            Product product,
            Integer quantity,
            StockMovementType type
    ) {
        StockMovement movement = new StockMovement();

        movement.setProduct(product);
        movement.setQuantity(quantity);
        movement.setType(type);
        movement.setCostPrice(product != null ? product.getCostPrice() : null);
        movement.setSalePrice(product != null ? product.getSalePrice() : null);
        movement.setProfitMargin(product != null ? product.getProfitMargin() : null);
        movement.setCreatedAt(LocalDateTime.now());

        return stockMovementRepository.save(movement);
    }

    /**
     * Registra uma saída de estoque decorrente de perda com o custo cadastrado no produto.
     *
     * @param product  Produto com baixa de estoque.
     * @param quantity Quantidade perdida.
     * @param reason   Motivo da perda.
     * @return Registro de perda salvo.
     */
    public StockMovement createLoss(
            Product product,
            Integer quantity,
            String reason
    ) {
        return createLoss(product, quantity, reason, null);
    }

    /**
     * Registra uma saída de estoque decorrente de perda permitindo custo unitário customizado.
     *
     * @param product         Produto com baixa de estoque.
     * @param quantity        Quantidade perdida.
     * @param reason          Motivo da perda.
     * @param customCostPrice Custo customizado opcional.
     * @return Registro de perda salvo.
     */
    public StockMovement createLoss(
            Product product,
            Integer quantity,
            String reason,
            BigDecimal customCostPrice
    ) {
        StockMovement movement = new StockMovement();

        movement.setProduct(product);
        movement.setQuantity(quantity);
        movement.setType(StockMovementType.LOSS);

        BigDecimal effectiveCost = (customCostPrice != null && customCostPrice.compareTo(BigDecimal.ZERO) >= 0)
                ? customCostPrice
                : (product != null ? product.getCostPrice() : null);

        movement.setCostPrice(effectiveCost);
        movement.setSalePrice(product != null ? product.getSalePrice() : null);
        movement.setProfitMargin(product != null ? product.getProfitMargin() : null);
        movement.setReason(reason);
        movement.setCreatedAt(LocalDateTime.now());

        return stockMovementRepository.save(movement);
    }

    /**
     * Retorna a lista de todas as perdas de estoque em ordem cronológica decrescente.
     *
     * @return Lista de DTOs com o detalhamento das perdas.
     */
    @Transactional(readOnly = true)
    public List<StockLossResponseDTO> getLosses() {
        return stockMovementRepository.findByTypeOrderByCreatedAtDesc(StockMovementType.LOSS)
                .stream()
                .map(StockLossResponseDTO::fromEntity)
                .toList();
    }
}
