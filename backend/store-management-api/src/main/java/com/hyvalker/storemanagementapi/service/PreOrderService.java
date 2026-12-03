package com.hyvalker.storemanagementapi.service;

import com.hyvalker.storemanagementapi.dto.*;
import com.hyvalker.storemanagementapi.exception.*;
import com.hyvalker.storemanagementapi.model.*;
import com.hyvalker.storemanagementapi.repository.PreOrderRepository;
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
 * Serviço de regras de negócio para Pedidos (Pré-Remessas / Cotações de Fornecedores):
 * <ul>
 *     <li>Mantém itens cotados totalmente isolados do estoque e PDV enquanto aguardam chegada;</li>
 *     <li>Calcula rateio pró-rata de frete e custos extras idêntico às remessas reais;</li>
 *     <li>Alimenta o Catálogo de Pré-pedidos (interno e Portal do Cliente);</li>
 *     <li>Converte o pedido conferido em uma Remessa real ({@link InboundShipment}), criando novos produtos
 *     quando necessário, transferindo fotos e efetivando estoque + CMP + StockMovement atomicamente.</li>
 * </ul>
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PreOrderService {

    private static final int INTERMEDIATE_SCALE = 10;

    private final PreOrderRepository preOrderRepository;
    private final SupplierRepository supplierRepository;
    private final ProductRepository productRepository;
    private final ProductService productService;
    private final InboundShipmentService inboundShipmentService;
    private final PreOrderItemImageService preOrderItemImageService;
    private final TaxonomyClassifierService taxonomyClassifierService;

    public List<PreOrderResponseDTO> findAll(PreOrderStatus status, Long supplierId) {
        List<PreOrder> preOrders;
        if (status != null && supplierId != null) {
            preOrders = preOrderRepository.findByStatusAndSupplierIdWithDetails(status, supplierId);
        } else if (status != null) {
            preOrders = preOrderRepository.findByStatusWithDetails(status);
        } else if (supplierId != null) {
            preOrders = preOrderRepository.findBySupplierIdWithDetails(supplierId);
        } else {
            preOrders = preOrderRepository.findAllWithDetails();
        }

        return preOrders.stream()
                .map(PreOrderResponseDTO::new)
                .toList();
    }

    public PreOrderResponseDTO findById(Long id) {
        PreOrder preOrder = preOrderRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new PreOrderNotFoundException("Pedido (pré-remessa) não encontrado."));
        return new PreOrderResponseDTO(preOrder);
    }

    /**
     * Retorna os itens sanitizados de pedidos em aberto (status OPEN) para o Catálogo de Pré-pedidos
     * (sem informações confidenciais de custos, margens ou fornecedores).
     */
    public List<ClientPreOrderItemDTO> findOpenCatalogItems(Long preOrderId) {
        List<PreOrder> openPreOrders = preOrderRepository.findByStatusWithDetails(PreOrderStatus.OPEN);
        return openPreOrders.stream()
                .filter(po -> preOrderId == null || po.getId().equals(preOrderId))
                .flatMap(po -> po.getItems().stream())
                .filter(item -> item.getQuantity() != null && item.getQuantity() > 0)
                .map(ClientPreOrderItemDTO::new)
                .toList();
    }

    @CacheEvict(value = "clientPreOrders", allEntries = true)
    @Transactional
    public PreOrderResponseDTO create(CreatePreOrderRequest request) {
        Supplier supplier = resolveActiveSupplier(request.getSupplierId());

        PreOrder preOrder = new PreOrder();
        preOrder.setStatus(PreOrderStatus.OPEN);
        applyPreOrderData(preOrder, supplier, request);

        PreOrder saved = preOrderRepository.save(preOrder);
        return new PreOrderResponseDTO(saved);
    }

    @CacheEvict(value = "clientPreOrders", allEntries = true)
    @Transactional
    public PreOrderResponseDTO update(Long id, CreatePreOrderRequest request) {
        PreOrder preOrder = preOrderRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new PreOrderNotFoundException("Pedido (pré-remessa) não encontrado."));

        if (preOrder.getStatus() == PreOrderStatus.CONVERTED) {
            throw new PreOrderAlreadyConvertedException(
                    "Não é possível alterar um pedido que já foi convertido em remessa real."
            );
        }
        if (preOrder.getStatus() == PreOrderStatus.CANCELED) {
            throw new InvalidPreOrderException("Não é possível alterar um pedido cancelado.");
        }

        Supplier supplier = resolveActiveSupplier(request.getSupplierId());
        applyPreOrderData(preOrder, supplier, request);

        PreOrder saved = preOrderRepository.save(preOrder);
        return new PreOrderResponseDTO(saved);
    }

    @CacheEvict(value = "clientPreOrders", allEntries = true)
    @Transactional
    public PreOrderResponseDTO cancel(Long id) {
        PreOrder preOrder = preOrderRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new PreOrderNotFoundException("Pedido (pré-remessa) não encontrado."));

        if (preOrder.getStatus() == PreOrderStatus.CONVERTED) {
            throw new PreOrderAlreadyConvertedException(
                    "Não é possível cancelar um pedido que já foi convertido em remessa real."
            );
        }

        preOrder.setStatus(PreOrderStatus.CANCELED);
        PreOrder saved = preOrderRepository.save(preOrder);
        return new PreOrderResponseDTO(saved);
    }

    @CacheEvict(value = "clientPreOrders", allEntries = true)
    @Transactional
    public void delete(Long id) {
        PreOrder preOrder = preOrderRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new PreOrderNotFoundException("Pedido (pré-remessa) não encontrado."));

        if (preOrder.getStatus() == PreOrderStatus.CONVERTED) {
            throw new PreOrderAlreadyConvertedException(
                    "Não é possível excluir um pedido já convertido em remessa real."
            );
        }

        for (PreOrderItem item : preOrder.getItems()) {
            preOrderItemImageService.deleteImageBinaryIfExists(item.getId());
        }

        preOrderRepository.delete(preOrder);
    }

    /**
     * Converte um Pedido (Pré-Remessa) conferido em uma Remessa de Entrada real ({@link InboundShipment})
     * e efetiva automaticamente estoque, Custo Médio Ponderado (CMP), preços de venda e auditoria em StockMovement.
     * <p>
     * Se {@code reviewRequest} for informado, aplica primeiro os ajustes de conferência de chegada
     * (itens removidos por mortalidade/falta, quantidades recebidas reais e custos reais de frete/extras).
     *
     * @param id            ID do pedido a converter.
     * @param reviewRequest Ajustes opcionais de conferência antes da efetivação.
     * @return Pedido marcado como {@link PreOrderStatus#CONVERTED} com referência à remessa gerada.
     */
    @CacheEvict(value = {"products_active_entities", "clientCatalog", "clientPreOrders"}, allEntries = true)
    @Transactional
    public PreOrderResponseDTO convertToShipment(Long id, ConvertPreOrderRequest reviewRequest) {
        PreOrder preOrder = preOrderRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new PreOrderNotFoundException("Pedido (pré-remessa) não encontrado."));

        if (preOrder.getStatus() == PreOrderStatus.CONVERTED) {
            throw new PreOrderAlreadyConvertedException("Este pedido já foi convertido em remessa anteriormente.");
        }
        if (preOrder.getStatus() == PreOrderStatus.CANCELED) {
            throw new InvalidPreOrderException("Não é possível converter um pedido cancelado.");
        }

        // Aplica ajustes opcionais feitos na tela de conferência de chegada
        if (reviewRequest != null) {
            if (reviewRequest.getFreightCost() != null) {
                preOrder.setFreightCost(normalizeMoney(reviewRequest.getFreightCost(), "O valor do frete não pode ser negativo."));
            }
            if (reviewRequest.getOtherCosts() != null) {
                preOrder.setOtherCosts(normalizeMoney(reviewRequest.getOtherCosts(), "Os outros custos não podem ser negativos."));
            }
            if (reviewRequest.getNotes() != null) {
                preOrder.setNotes(!reviewRequest.getNotes().isBlank() ? reviewRequest.getNotes().trim() : null);
            }
            if (reviewRequest.getItems() != null) {
                if (reviewRequest.getItems().isEmpty()) {
                    throw new InvalidPreOrderException("Selecione pelo menos um item recebido para converter o pedido em remessa.");
                }
                applyItemsPreservingIds(preOrder, reviewRequest.getItems());
            }
        }

        if (preOrder.getItems() == null || preOrder.getItems().isEmpty()) {
            throw new InvalidPreOrderException("Não é possível converter um pedido sem itens.");
        }

        recalculateAllocation(preOrder);

        // Garante que cada item possui um Product real no catálogo (vinculando existente ou criando novo com estoque 0)
        List<CreateInboundShipmentItemRequest> shipmentItems = new ArrayList<>();
        for (PreOrderItem item : preOrder.getItems()) {
            Product targetProduct = resolveOrCreateProductForItem(item);
            item.setProduct(targetProduct);

            CreateInboundShipmentItemRequest shipmentItem = new CreateInboundShipmentItemRequest();
            shipmentItem.setProductId(targetProduct.getId());
            shipmentItem.setQuantity(item.getQuantity());
            shipmentItem.setBaseUnitCost(item.getBaseUnitCost());
            shipmentItem.setSuggestedSalePrice(item.getSalePrice());
            shipmentItems.add(shipmentItem);
        }

        CreateInboundShipmentRequest shipmentRequest = new CreateInboundShipmentRequest();
        shipmentRequest.setSupplierId(preOrder.getSupplier().getId());
        shipmentRequest.setShipmentDate(
                reviewRequest != null && reviewRequest.getShipmentDate() != null
                        ? reviewRequest.getShipmentDate()
                        : LocalDate.now()
        );
        shipmentRequest.setFreightCost(preOrder.getFreightCost());
        shipmentRequest.setOtherCosts(preOrder.getOtherCosts());
        shipmentRequest.setNotes(buildConvertedShipmentNotes(preOrder));
        shipmentRequest.setItems(shipmentItems);

        InboundShipmentResponseDTO createdShipment = inboundShipmentService.create(shipmentRequest);
        inboundShipmentService.complete(createdShipment.getId());

        preOrder.setStatus(PreOrderStatus.CONVERTED);
        preOrder.setConvertedAt(LocalDateTime.now());
        preOrder.setConvertedShipmentId(createdShipment.getId());

        PreOrder saved = preOrderRepository.save(preOrder);
        return new PreOrderResponseDTO(saved);
    }

    private Product resolveOrCreateProductForItem(PreOrderItem item) {
        if (item.getProduct() != null && item.getProduct().getId() != null) {
            Product existing = productRepository.findById(item.getProduct().getId())
                    .orElseThrow(() -> new ProductNotFoundException(
                            "Produto vinculado não encontrado (ID: " + item.getProduct().getId() + ")."
                    ));
            if (!Boolean.TRUE.equals(existing.getActive())) {
                throw new InvalidPreOrderException(
                        "O produto vinculado está inativo e não pode receber entrada: " + existing.getName()
                );
            }
            return existing;
        }

        String trimmedName = item.getName() != null ? item.getName().trim().replaceAll("\\s+", " ") : "";
        String normalizedName = trimmedName.toLowerCase(Locale.ROOT);

        Optional<Product> matchedByName = productRepository.findFirstByNormalizedNameAndActiveTrue(normalizedName);
        if (matchedByName.isPresent()) {
            return matchedByName.get();
        }

        CreateProductRequest createReq = new CreateProductRequest();
        createReq.setName(trimmedName);
        createReq.setType(item.getType() != null ? item.getType() : Type.LIVING);
        createReq.setSubCategory(item.getSubCategory());
        createReq.setQuantity(0); // Estoque 0 para que a conclusão da remessa some a quantidade exata sem duplicidade
        createReq.setCostPrice(item.getEffectiveUnitCost() != null ? item.getEffectiveUnitCost() : BigDecimal.ZERO);
        createReq.setSalePrice(item.getSalePrice() != null ? item.getSalePrice() : BigDecimal.ZERO);
        createReq.setBarcode(item.getBarcode() != null && !item.getBarcode().isBlank() ? item.getBarcode().trim() : null);

        // Se o imageSlug for um upload temporário do pré-pedido (/api/pre-orders/...), transferimos os bytes após criar
        boolean hasCustomPreOrderImage = item.getImageSlug() != null
                && item.getImageSlug().startsWith("/api/pre-orders/");
        if (!hasCustomPreOrderImage && isSafeCatalogImageSlug(item.getImageSlug())) {
            createReq.setImageSlug(item.getImageSlug().trim());
        }

        ProductResponseDTO createdDto = productService.create(createReq);
        Product createdProduct = productRepository.findById(createdDto.getId())
                .orElseThrow(() -> new ProductNotFoundException("Falha ao localizar produto recém-criado."));

        if (item.getId() != null) {
            preOrderItemImageService.copyImageToProductIfPresent(item.getId(), createdProduct);
        }

        return createdProduct;
    }

    private boolean isSafeCatalogImageSlug(String slug) {
        if (slug == null || slug.isBlank()) return false;
        String lower = slug.trim().toLowerCase(Locale.ROOT);
        return !lower.startsWith("http://")
                && !lower.startsWith("https://")
                && !lower.startsWith("javascript:")
                && !lower.startsWith("data:")
                && !slug.contains("..");
    }

    private String buildConvertedShipmentNotes(PreOrder preOrder) {
        String label = preOrder.getTitle() != null && !preOrder.getTitle().isBlank()
                ? "Pedido #" + preOrder.getId() + " (" + preOrder.getTitle().trim() + ")"
                : "Pedido #" + preOrder.getId();
        String prefix = "Convertido do " + label;
        if (preOrder.getNotes() != null && !preOrder.getNotes().isBlank()) {
            return prefix + " — " + preOrder.getNotes().trim();
        }
        return prefix;
    }

    private Supplier resolveActiveSupplier(Long supplierId) {
        if (supplierId == null) {
            throw new InvalidPreOrderException("O fornecedor do pedido é obrigatório.");
        }
        Supplier supplier = supplierRepository.findById(supplierId)
                .orElseThrow(() -> new SupplierNotFoundException("Fornecedor não encontrado."));
        if (!Boolean.TRUE.equals(supplier.getActive())) {
            throw new InvalidPreOrderException("O fornecedor selecionado está inativo.");
        }
        return supplier;
    }

    private void applyPreOrderData(PreOrder preOrder, Supplier supplier, CreatePreOrderRequest request) {
        if (request.getItems() == null || request.getItems().isEmpty()) {
            throw new InvalidPreOrderException("O pedido deve conter pelo menos um item.");
        }

        BigDecimal freightCost = normalizeMoney(request.getFreightCost(), "O valor do frete não pode ser negativo.");
        BigDecimal otherCosts = normalizeMoney(request.getOtherCosts(), "Os outros custos não podem ser negativos.");

        preOrder.setSupplier(supplier);
        preOrder.setTitle(request.getTitle() != null && !request.getTitle().isBlank() ? request.getTitle().trim() : null);
        preOrder.setExpectedArrivalDate(request.getExpectedArrivalDate());
        preOrder.setFreightCost(freightCost);
        preOrder.setOtherCosts(otherCosts);
        preOrder.setNotes(request.getNotes() != null && !request.getNotes().isBlank() ? request.getNotes().trim() : null);

        applyItemsPreservingIds(preOrder, request.getItems());
        recalculateAllocation(preOrder);
    }

    private void applyItemsPreservingIds(PreOrder preOrder, List<CreatePreOrderItemRequest> itemRequests) {
        Map<Long, PreOrderItem> existingById = new HashMap<>();
        for (PreOrderItem existing : preOrder.getItems()) {
            if (existing.getId() != null) {
                existingById.put(existing.getId(), existing);
            }
        }

        Set<Long> retainedIds = new HashSet<>();
        List<PreOrderItem> updatedItems = new ArrayList<>();

        for (CreatePreOrderItemRequest itemReq : itemRequests) {
            if (itemReq.getName() == null || itemReq.getName().isBlank()) {
                throw new InvalidPreOrderException("Todos os itens devem informar um nome válido.");
            }
            if (itemReq.getType() == null) {
                throw new InvalidPreOrderException("Todos os itens devem informar o tipo (Ser-vivo ou Produto).");
            }
            if (itemReq.getQuantity() == null || itemReq.getQuantity() <= 0) {
                throw new InvalidPreOrderException("A quantidade de cada item deve ser maior que zero.");
            }
            BigDecimal baseUnitCost = normalizeMoney(itemReq.getBaseUnitCost(), "O custo unitário base não pode ser negativo.");
            BigDecimal salePrice = normalizeMoney(itemReq.getSalePrice(), "O preço de venda não pode ser negativo.");

            Product linkedProduct = null;
            if (itemReq.getProductId() != null) {
                linkedProduct = productRepository.findById(itemReq.getProductId())
                        .orElseThrow(() -> new ProductNotFoundException(
                                "Produto não encontrado (ID: " + itemReq.getProductId() + ")."
                        ));
                if (!Boolean.TRUE.equals(linkedProduct.getActive())) {
                    throw new InvalidPreOrderException(
                            "Não é possível vincular um produto inativo ao pedido: " + linkedProduct.getName()
                    );
                }
            }

            PreOrderItem item;
            if (itemReq.getId() != null && existingById.containsKey(itemReq.getId())) {
                item = existingById.get(itemReq.getId());
                retainedIds.add(item.getId());
            } else {
                item = new PreOrderItem();
                item.setPreOrder(preOrder);
            }

            String cleanedName = itemReq.getName().trim().replaceAll("\\s+", " ");
            SubCategory resolvedSubCategory = itemReq.getSubCategory();
            if (resolvedSubCategory == null && linkedProduct != null) {
                resolvedSubCategory = linkedProduct.getSubCategory();
            }
            if (resolvedSubCategory == null) {
                resolvedSubCategory = taxonomyClassifierService.classifySubCategory(cleanedName, itemReq.getType());
            }

            item.setProduct(linkedProduct);
            item.setName(cleanedName);
            item.setType(itemReq.getType());
            item.setSubCategory(resolvedSubCategory);
            item.setBarcode(itemReq.getBarcode() != null && !itemReq.getBarcode().isBlank() ? itemReq.getBarcode().trim() : null);
            item.setQuantity(itemReq.getQuantity());
            item.setBaseUnitCost(baseUnitCost);
            item.setEffectiveUnitCost(baseUnitCost);
            item.setSalePrice(salePrice);
            item.setProfitMargin(itemReq.getProfitMargin());
            item.setNotes(itemReq.getNotes() != null && !itemReq.getNotes().isBlank() ? itemReq.getNotes().trim() : null);

            // Preserva foto própria já enviada (/api/pre-orders/items/{id}/image) salvo se substituída explicitamente
            boolean keepExistingUploadedPhoto = item.getImageSlug() != null
                    && item.getImageSlug().startsWith("/api/pre-orders/")
                    && (itemReq.getImageSlug() == null || itemReq.getImageSlug().isBlank() || itemReq.getImageSlug().startsWith("/api/pre-orders/"));

            if (!keepExistingUploadedPhoto) {
                if (itemReq.getImageSlug() != null && !itemReq.getImageSlug().isBlank()) {
                    item.setImageSlug(itemReq.getImageSlug().trim());
                } else if (linkedProduct != null && linkedProduct.getImageSlug() != null && !linkedProduct.getImageSlug().isBlank()) {
                    item.setImageSlug(linkedProduct.getImageSlug());
                } else {
                    item.setImageSlug(null);
                }
            }

            updatedItems.add(item);
        }

        // Remove imagens binárias de itens que foram excluídos da lista
        for (Map.Entry<Long, PreOrderItem> entry : existingById.entrySet()) {
            if (!retainedIds.contains(entry.getKey())) {
                preOrderItemImageService.deleteImageBinaryIfExists(entry.getKey());
            }
        }

        preOrder.getItems().clear();
        preOrder.getItems().addAll(updatedItems);
    }

    /**
     * Calcula os totais do pedido e o Custo Unitário Efetivo de cada item via rateio pró-rata ao valor,
     * derivando também a margem de lucro sobre o custo efetivo.
     */
    void recalculateAllocation(PreOrder preOrder) {
        BigDecimal freightCost = preOrder.getFreightCost() != null ? preOrder.getFreightCost() : BigDecimal.ZERO;
        BigDecimal otherCosts = preOrder.getOtherCosts() != null ? preOrder.getOtherCosts() : BigDecimal.ZERO;
        BigDecimal extraCostsTotal = freightCost.add(otherCosts);

        BigDecimal productsTotal = BigDecimal.ZERO;
        int totalQuantity = 0;

        for (PreOrderItem item : preOrder.getItems()) {
            BigDecimal itemBaseTotal = item.getBaseUnitCost()
                    .multiply(BigDecimal.valueOf(item.getQuantity()));
            productsTotal = productsTotal.add(itemBaseTotal);
            totalQuantity += item.getQuantity();
        }

        productsTotal = productsTotal.setScale(2, RoundingMode.HALF_UP);
        BigDecimal totalAmount = productsTotal.add(extraCostsTotal).setScale(2, RoundingMode.HALF_UP);

        preOrder.setProductsTotal(productsTotal);
        preOrder.setTotalAmount(totalAmount);

        for (PreOrderItem item : preOrder.getItems()) {
            BigDecimal quantityBd = BigDecimal.valueOf(item.getQuantity());
            BigDecimal baseUnitCost = item.getBaseUnitCost();

            BigDecimal effectiveUnitCost;
            if (extraCostsTotal.compareTo(BigDecimal.ZERO) == 0) {
                effectiveUnitCost = baseUnitCost.setScale(2, RoundingMode.HALF_UP);
            } else {
                BigDecimal itemWeight;
                if (productsTotal.compareTo(BigDecimal.ZERO) > 0) {
                    BigDecimal itemBaseTotal = baseUnitCost.multiply(quantityBd);
                    itemWeight = itemBaseTotal.divide(productsTotal, INTERMEDIATE_SCALE, RoundingMode.HALF_UP);
                } else {
                    itemWeight = quantityBd.divide(BigDecimal.valueOf(totalQuantity), INTERMEDIATE_SCALE, RoundingMode.HALF_UP);
                }

                BigDecimal itemExtraCost = extraCostsTotal.multiply(itemWeight);
                BigDecimal extraPerUnit = itemExtraCost.divide(quantityBd, INTERMEDIATE_SCALE, RoundingMode.HALF_UP);
                effectiveUnitCost = baseUnitCost.add(extraPerUnit).setScale(2, RoundingMode.HALF_UP);
            }

            item.setEffectiveUnitCost(effectiveUnitCost);

            if (effectiveUnitCost.compareTo(BigDecimal.ZERO) > 0 && item.getSalePrice() != null) {
                BigDecimal margin = item.getSalePrice()
                        .subtract(effectiveUnitCost)
                        .divide(effectiveUnitCost, 4, RoundingMode.HALF_UP)
                        .multiply(BigDecimal.valueOf(100))
                        .setScale(2, RoundingMode.HALF_UP);
                item.setProfitMargin(margin);
            } else {
                item.setProfitMargin(null);
            }
        }
    }

    private BigDecimal normalizeMoney(BigDecimal value, String negativeErrorMessage) {
        if (value == null) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        if (value.compareTo(BigDecimal.ZERO) < 0) {
            throw new InvalidPreOrderException(negativeErrorMessage);
        }
        return value.setScale(2, RoundingMode.HALF_UP);
    }
}
