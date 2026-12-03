package com.hyvalker.storemanagementapi.service;

import com.hyvalker.storemanagementapi.dto.CreateInboundShipmentItemRequest;
import com.hyvalker.storemanagementapi.dto.CreateInboundShipmentRequest;
import com.hyvalker.storemanagementapi.dto.InboundShipmentResponseDTO;
import com.hyvalker.storemanagementapi.exception.*;
import com.hyvalker.storemanagementapi.model.*;
import com.hyvalker.storemanagementapi.repository.InboundShipmentRepository;
import com.hyvalker.storemanagementapi.repository.ProductRepository;
import com.hyvalker.storemanagementapi.repository.SupplierRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Serviço de regras de negócio para Remessas de Entrada (Compras em Lote):
 * <ul>
 *     <li>Rateio proporcional ao valor (pró-rata) de frete e outros custos extras para cálculo do Custo Unitário Efetivo;</li>
 *     <li>Efetivação da remessa com atualização de estoque, Custo Médio Ponderado (CMP), preço de venda opcional e auditoria em StockMovement.</li>
 * </ul>
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class InboundShipmentService {

    private static final int INTERMEDIATE_SCALE = 10;

    private final InboundShipmentRepository shipmentRepository;
    private final SupplierRepository supplierRepository;
    private final ProductRepository productRepository;
    private final StockMovementService stockMovementService;

    public List<InboundShipmentResponseDTO> findAll(InboundShipmentStatus status, Long supplierId) {
        List<InboundShipment> shipments;
        if (status != null && supplierId != null) {
            shipments = shipmentRepository.findByStatusAndSupplierIdWithDetails(status, supplierId);
        } else if (status != null) {
            shipments = shipmentRepository.findByStatusWithDetails(status);
        } else if (supplierId != null) {
            shipments = shipmentRepository.findBySupplierIdWithDetails(supplierId);
        } else {
            shipments = shipmentRepository.findAllWithDetails();
        }

        return shipments.stream()
                .map(InboundShipmentResponseDTO::new)
                .toList();
    }

    public InboundShipmentResponseDTO findById(Long id) {
        InboundShipment shipment = shipmentRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new InboundShipmentNotFoundException("Remessa de entrada não encontrada."));
        return new InboundShipmentResponseDTO(shipment);
    }

    @Transactional
    public InboundShipmentResponseDTO create(CreateInboundShipmentRequest request) {
        Supplier supplier = resolveActiveSupplier(request.getSupplierId());

        InboundShipment shipment = new InboundShipment();
        shipment.setStatus(InboundShipmentStatus.PENDING);
        applyShipmentData(shipment, supplier, request);

        InboundShipment saved = shipmentRepository.save(shipment);
        return new InboundShipmentResponseDTO(saved);
    }

    @Transactional
    public InboundShipmentResponseDTO update(Long id, CreateInboundShipmentRequest request) {
        InboundShipment shipment = shipmentRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new InboundShipmentNotFoundException("Remessa de entrada não encontrada."));

        if (shipment.getStatus() == InboundShipmentStatus.COMPLETED) {
            throw new InboundShipmentAlreadyCompletedException(
                    "Não é possível alterar uma remessa que já foi concluída e efetivada no estoque."
            );
        }

        Supplier supplier = resolveActiveSupplier(request.getSupplierId());
        applyShipmentData(shipment, supplier, request);

        InboundShipment saved = shipmentRepository.save(shipment);
        return new InboundShipmentResponseDTO(saved);
    }

    @Transactional
    public void delete(Long id) {
        InboundShipment shipment = shipmentRepository.findById(id)
                .orElseThrow(() -> new InboundShipmentNotFoundException("Remessa de entrada não encontrada."));

        if (shipment.getStatus() == InboundShipmentStatus.COMPLETED) {
            throw new InboundShipmentAlreadyCompletedException(
                    "Não é possível excluir uma remessa já concluída pois ela compõe o histórico auditável de estoque."
            );
        }

        shipmentRepository.delete(shipment);
    }

    /**
     * Conclui (efetiva) uma remessa pendente, aplicando as regras de negócio:
     * A) Soma a quantidade de cada item ao estoque atual do Produto;
     * B) Recalcula o Preço de Custo do Produto via Custo Médio Ponderado (CMP):
     *    ((Qtd Atual * Custo Atual) + (Qtd Nova * Custo Efetivo Novo)) / (Qtd Atual + Qtd Nova);
     * C) Atualiza o Preço de Venda do Produto caso suggestedSalePrice tenha sido informado;
     * D) Recalcula a margem de lucro e gera registro de entrada em StockMovement.
     *
     * @param id ID da remessa a ser concluída.
     * @return Remessa concluída com dados atualizados.
     */
    @CacheEvict(value = {"products_active_entities", "clientCatalog"}, allEntries = true)
    @Transactional
    public InboundShipmentResponseDTO complete(Long id) {
        InboundShipment shipment = shipmentRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new InboundShipmentNotFoundException("Remessa de entrada não encontrada."));

        if (shipment.getStatus() == InboundShipmentStatus.COMPLETED) {
            throw new InboundShipmentAlreadyCompletedException("Esta remessa já foi concluída anteriormente.");
        }

        if (shipment.getItems() == null || shipment.getItems().isEmpty()) {
            throw new InvalidInboundShipmentException("Não é possível concluir uma remessa sem itens.");
        }

        // Recalcula o rateio antes de efetivar para garantir integridade matemática absoluta
        recalculateAllocation(shipment);

        // Ordena os IDs de produto para adquirir locks pessimistas em ordem determinística (evita deadlocks)
        List<Long> sortedProductIds = shipment.getItems().stream()
                .map(item -> item.getProduct().getId())
                .distinct()
                .sorted()
                .toList();

        Map<Long, Product> lockedProducts = new HashMap<>();
        for (Long productId : sortedProductIds) {
            Product lockedProduct = productRepository.findByIdWithLock(productId)
                    .or(() -> productRepository.findById(productId))
                    .orElseThrow(() -> new ProductNotFoundException("Produto não encontrado (ID: " + productId + ")."));

            if (!Boolean.TRUE.equals(lockedProduct.getActive())) {
                throw new InvalidInboundShipmentException(
                        "Não é possível efetivar entrada para o produto inativo: " + lockedProduct.getName()
                );
            }
            lockedProducts.put(productId, lockedProduct);
        }

        String supplierName = shipment.getSupplier() != null ? shipment.getSupplier().getName() : "Fornecedor";
        String movementReason = "Remessa #" + shipment.getId() + " - " + supplierName;

        for (InboundShipmentItem item : shipment.getItems()) {
            Product product = lockedProducts.get(item.getProduct().getId());

            int currentQty = product.getQuantity() != null ? Math.max(product.getQuantity(), 0) : 0;
            BigDecimal currentCost = product.getCostPrice() != null ? product.getCostPrice() : BigDecimal.ZERO;

            int incomingQty = item.getQuantity();
            BigDecimal newEffectiveCost = item.getEffectiveUnitCost();

            // A) Soma a quantidade recebida ao estoque atual
            int newTotalQty = currentQty + incomingQty;
            product.setQuantity(newTotalQty);

            // B) Custo Médio Ponderado (CMP):
            // ((Qtd Atual * Custo Atual) + (Qtd Nova * Custo Efetivo Novo)) / (Qtd Atual + Qtd Nova)
            BigDecimal currentTotalValue = currentCost.multiply(BigDecimal.valueOf(currentQty));
            BigDecimal incomingTotalValue = newEffectiveCost.multiply(BigDecimal.valueOf(incomingQty));
            BigDecimal weightedAverageCost = currentTotalValue
                    .add(incomingTotalValue)
                    .divide(BigDecimal.valueOf(newTotalQty), 2, RoundingMode.HALF_UP);

            product.setCostPrice(weightedAverageCost);

            // C) Atualiza o Preço de Venda caso o usuário tenha informado um Novo Preço de Venda no item
            if (item.getSuggestedSalePrice() != null) {
                product.setSalePrice(item.getSuggestedSalePrice().setScale(2, RoundingMode.HALF_UP));
            }

            // Recalcula a margem de lucro sobre o novo CMP para manter consistência cadastral
            BigDecimal finalSalePrice = product.getSalePrice();
            if (weightedAverageCost.compareTo(BigDecimal.ZERO) > 0 && finalSalePrice != null) {
                BigDecimal updatedMargin = finalSalePrice
                        .subtract(weightedAverageCost)
                        .divide(weightedAverageCost, 4, RoundingMode.HALF_UP)
                        .multiply(BigDecimal.valueOf(100))
                        .setScale(2, RoundingMode.HALF_UP);
                product.setProfitMargin(updatedMargin);
            } else {
                product.setProfitMargin(null);
            }

            Product savedProduct = productRepository.save(product);
            item.setProduct(savedProduct);

            // Auditoria obrigatória em StockMovement
            stockMovementService.createEntry(
                    savedProduct,
                    incomingQty,
                    newEffectiveCost,
                    savedProduct.getSalePrice(),
                    savedProduct.getProfitMargin(),
                    movementReason
            );
        }

        shipment.setStatus(InboundShipmentStatus.COMPLETED);
        shipment.setCompletedAt(LocalDateTime.now());

        InboundShipment savedShipment = shipmentRepository.save(shipment);
        return new InboundShipmentResponseDTO(savedShipment);
    }

    private Supplier resolveActiveSupplier(Long supplierId) {
        if (supplierId == null) {
            throw new InvalidInboundShipmentException("O fornecedor da remessa é obrigatório.");
        }
        Supplier supplier = supplierRepository.findById(supplierId)
                .orElseThrow(() -> new SupplierNotFoundException("Fornecedor não encontrado."));
        if (!Boolean.TRUE.equals(supplier.getActive())) {
            throw new InvalidInboundShipmentException("O fornecedor selecionado está inativo.");
        }
        return supplier;
    }

    private void applyShipmentData(
            InboundShipment shipment,
            Supplier supplier,
            CreateInboundShipmentRequest request
    ) {
        if (request.getItems() == null || request.getItems().isEmpty()) {
            throw new InvalidInboundShipmentException("A remessa deve conter pelo menos um item.");
        }

        BigDecimal freightCost = normalizeMoney(request.getFreightCost(), "O valor do frete não pode ser negativo.");
        BigDecimal otherCosts = normalizeMoney(request.getOtherCosts(), "Os outros custos não podem ser negativos.");

        shipment.setSupplier(supplier);
        shipment.setShipmentDate(request.getShipmentDate() != null ? request.getShipmentDate() : LocalDate.now());
        shipment.setFreightCost(freightCost);
        shipment.setOtherCosts(otherCosts);
        shipment.setNotes(request.getNotes() != null && !request.getNotes().isBlank() ? request.getNotes().trim() : null);

        // Carrega os produtos referenciados
        List<InboundShipmentItem> newItems = new ArrayList<>();
        for (CreateInboundShipmentItemRequest itemReq : request.getItems()) {
            if (itemReq.getProductId() == null) {
                throw new InvalidInboundShipmentException("Todos os itens devem informar um produto válido.");
            }
            if (itemReq.getQuantity() == null || itemReq.getQuantity() <= 0) {
                throw new InvalidInboundShipmentException("A quantidade de cada item deve ser maior que zero.");
            }
            BigDecimal baseUnitCost = normalizeMoney(
                    itemReq.getBaseUnitCost(),
                    "O custo unitário base não pode ser negativo."
            );
            BigDecimal suggestedSalePrice = null;
            if (itemReq.getSuggestedSalePrice() != null) {
                if (itemReq.getSuggestedSalePrice().compareTo(BigDecimal.ZERO) < 0) {
                    throw new InvalidInboundShipmentException("O novo preço de venda sugerido não pode ser negativo.");
                }
                suggestedSalePrice = itemReq.getSuggestedSalePrice().setScale(2, RoundingMode.HALF_UP);
            }

            Product product = productRepository.findById(itemReq.getProductId())
                    .orElseThrow(() -> new ProductNotFoundException(
                            "Produto não encontrado (ID: " + itemReq.getProductId() + ")."
                    ));
            if (!Boolean.TRUE.equals(product.getActive())) {
                throw new InvalidInboundShipmentException(
                        "Não é possível adicionar o produto inativo à remessa: " + product.getName()
                );
            }

            InboundShipmentItem item = new InboundShipmentItem();
            item.setShipment(shipment);
            item.setProduct(product);
            item.setQuantity(itemReq.getQuantity());
            item.setBaseUnitCost(baseUnitCost);
            item.setEffectiveUnitCost(baseUnitCost);
            item.setSuggestedSalePrice(suggestedSalePrice);

            newItems.add(item);
        }

        shipment.getItems().clear();
        shipment.getItems().addAll(newItems);

        recalculateAllocation(shipment);
    }

    /**
     * Calcula os totais da remessa e o Custo Unitário Efetivo de cada item via rateio pró-rata ao valor:
     * <ul>
     *     <li>Peso do Item = (Custo Base do Item * Quantidade) / Valor Total dos Produtos da Remessa</li>
     *     <li>Custo Extra do Item = (Frete + Outros Custos) * Peso do Item</li>
     *     <li>Custo Unitário Efetivo = Custo Base + (Custo Extra do Item / Quantidade)</li>
     * </ul>
     */
    void recalculateAllocation(InboundShipment shipment) {
        BigDecimal freightCost = shipment.getFreightCost() != null ? shipment.getFreightCost() : BigDecimal.ZERO;
        BigDecimal otherCosts = shipment.getOtherCosts() != null ? shipment.getOtherCosts() : BigDecimal.ZERO;
        BigDecimal extraCostsTotal = freightCost.add(otherCosts);

        BigDecimal productsTotal = BigDecimal.ZERO;
        int totalQuantity = 0;

        for (InboundShipmentItem item : shipment.getItems()) {
            BigDecimal itemBaseTotal = item.getBaseUnitCost()
                    .multiply(BigDecimal.valueOf(item.getQuantity()));
            productsTotal = productsTotal.add(itemBaseTotal);
            totalQuantity += item.getQuantity();
        }

        productsTotal = productsTotal.setScale(2, RoundingMode.HALF_UP);
        BigDecimal totalAmount = productsTotal.add(extraCostsTotal).setScale(2, RoundingMode.HALF_UP);

        shipment.setProductsTotal(productsTotal);
        shipment.setTotalAmount(totalAmount);

        for (InboundShipmentItem item : shipment.getItems()) {
            BigDecimal quantityBd = BigDecimal.valueOf(item.getQuantity());
            BigDecimal baseUnitCost = item.getBaseUnitCost();

            if (extraCostsTotal.compareTo(BigDecimal.ZERO) == 0) {
                item.setEffectiveUnitCost(baseUnitCost.setScale(2, RoundingMode.HALF_UP));
                continue;
            }

            BigDecimal itemWeight;
            if (productsTotal.compareTo(BigDecimal.ZERO) > 0) {
                // Peso do Item = (Custo Base do Item * Quantidade) / Valor Total dos Produtos da Remessa
                BigDecimal itemBaseTotal = baseUnitCost.multiply(quantityBd);
                itemWeight = itemBaseTotal.divide(productsTotal, INTERMEDIATE_SCALE, RoundingMode.HALF_UP);
            } else {
                // Fallback seguro quando todos os produtos têm custo base zero (bonificação) mas há frete/extras
                itemWeight = quantityBd.divide(BigDecimal.valueOf(totalQuantity), INTERMEDIATE_SCALE, RoundingMode.HALF_UP);
            }

            // Custo Extra do Item = (Frete + Outros Custos) * Peso do Item
            BigDecimal itemExtraCost = extraCostsTotal.multiply(itemWeight);

            // Custo Unitário Efetivo = Custo Base + (Custo Extra do Item / Quantidade)
            BigDecimal extraPerUnit = itemExtraCost.divide(quantityBd, INTERMEDIATE_SCALE, RoundingMode.HALF_UP);
            BigDecimal effectiveUnitCost = baseUnitCost.add(extraPerUnit).setScale(2, RoundingMode.HALF_UP);

            item.setEffectiveUnitCost(effectiveUnitCost);
        }
    }

    private BigDecimal normalizeMoney(BigDecimal value, String negativeErrorMessage) {
        if (value == null) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        if (value.compareTo(BigDecimal.ZERO) < 0) {
            throw new InvalidInboundShipmentException(negativeErrorMessage);
        }
        return value.setScale(2, RoundingMode.HALF_UP);
    }
}
