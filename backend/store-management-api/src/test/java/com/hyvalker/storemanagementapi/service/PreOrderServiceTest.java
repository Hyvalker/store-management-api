package com.hyvalker.storemanagementapi.service;

import com.hyvalker.storemanagementapi.dto.*;
import com.hyvalker.storemanagementapi.exception.InvalidPreOrderException;
import com.hyvalker.storemanagementapi.exception.PreOrderAlreadyConvertedException;
import com.hyvalker.storemanagementapi.model.*;
import com.hyvalker.storemanagementapi.repository.PreOrderRepository;
import com.hyvalker.storemanagementapi.repository.ProductRepository;
import com.hyvalker.storemanagementapi.repository.SupplierRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PreOrderServiceTest {

    @Mock
    private PreOrderRepository preOrderRepository;

    @Mock
    private SupplierRepository supplierRepository;

    @Mock
    private ProductRepository productRepository;

    @Mock
    private ProductService productService;

    @Mock
    private InboundShipmentService inboundShipmentService;

    @Mock
    private PreOrderItemImageService preOrderItemImageService;

    @Mock
    private TaxonomyClassifierService taxonomyClassifierService;

    @InjectMocks
    private PreOrderService preOrderService;

    private Supplier activeSupplier(Long id, String name) {
        Supplier s = new Supplier();
        s.setId(id);
        s.setName(name);
        s.setActive(true);
        return s;
    }

    private Product activeProduct(Long id, String name, int qty, BigDecimal cost, BigDecimal sale) {
        Product p = new Product();
        p.setId(id);
        p.setName(name);
        p.setNormalizedName(name.toLowerCase());
        p.setType(Type.LIVING);
        p.setSubCategory(SubCategory.MARINE_FISH);
        p.setQuantity(qty);
        p.setCostPrice(cost);
        p.setSalePrice(sale);
        p.setActive(true);
        return p;
    }

    @Test
    @DisplayName("Deve criar pedido (pré-remessa) calculando rateio pró-rata de frete/extras e margem sobre custo efetivo")
    void shouldCreatePreOrderWithProRataAllocation() {
        Supplier supplier = activeSupplier(1L, "AquaImports");

        CreatePreOrderItemRequest item1 = new CreatePreOrderItemRequest();
        item1.setName("Yellow Tang (Zebrasoma flavescens)");
        item1.setType(Type.LIVING);
        item1.setSubCategory(SubCategory.MARINE_FISH);
        item1.setQuantity(2);
        item1.setBaseUnitCost(BigDecimal.valueOf(400.00)); // 800.00 (80%)
        item1.setSalePrice(BigDecimal.valueOf(880.00));

        CreatePreOrderItemRequest item2 = new CreatePreOrderItemRequest();
        item2.setName("Palhaço Ocellaris (Amphiprion ocellaris)");
        item2.setType(Type.LIVING);
        item2.setSubCategory(SubCategory.MARINE_FISH);
        item2.setQuantity(4);
        item2.setBaseUnitCost(BigDecimal.valueOf(50.00)); // 200.00 (20%)
        item2.setSalePrice(BigDecimal.valueOf(110.00));

        CreatePreOrderRequest request = new CreatePreOrderRequest();
        request.setTitle("Lote Marinhos Dezembro");
        request.setSupplierId(1L);
        request.setExpectedArrivalDate(LocalDate.of(2026, 12, 10));
        request.setFreightCost(BigDecimal.valueOf(80.00));
        request.setOtherCosts(BigDecimal.valueOf(20.00)); // Extras total = 100.00
        request.setItems(List.of(item1, item2));

        when(supplierRepository.findById(1L)).thenReturn(Optional.of(supplier));
        when(preOrderRepository.save(any(PreOrder.class))).thenAnswer(inv -> {
            PreOrder po = inv.getArgument(0);
            po.setId(10L);
            return po;
        });

        PreOrderResponseDTO result = preOrderService.create(request);

        assertThat(result.getId()).isEqualTo(10L);
        assertThat(result.getStatus()).isEqualTo(PreOrderStatus.OPEN);
        assertThat(result.getProductsTotal()).isEqualByComparingTo("1000.00");
        assertThat(result.getTotalAmount()).isEqualByComparingTo("1100.00");
        // Item 1: peso 0.8 -> extra 80.00 / 2 = +40.00 -> efetivo 440.00 -> margem (880-440)/440 = 100%
        assertThat(result.getItems().get(0).getEffectiveUnitCost()).isEqualByComparingTo("440.00");
        assertThat(result.getItems().get(0).getProfitMargin()).isEqualByComparingTo("100.00");
        // Item 2: peso 0.2 -> extra 20.00 / 4 = +5.00 -> efetivo 55.00 -> margem (110-55)/55 = 100%
        assertThat(result.getItems().get(1).getEffectiveUnitCost()).isEqualByComparingTo("55.00");
        assertThat(result.getItems().get(1).getProfitMargin()).isEqualByComparingTo("100.00");
    }

    @Test
    @DisplayName("Deve converter pedido em remessa real criando produto novo com estoque 0, copiando foto e efetivando estoque")
    void shouldConvertPreOrderCreatingNewProductAndCompletingShipment() {
        Supplier supplier = activeSupplier(1L, "AquaImports");
        Product existingProduct = activeProduct(5L, "Blue Tang", 2, BigDecimal.valueOf(300), BigDecimal.valueOf(600));

        PreOrder preOrder = new PreOrder();
        preOrder.setId(20L);
        preOrder.setTitle("Pedido Dezembro");
        preOrder.setSupplier(supplier);
        preOrder.setStatus(PreOrderStatus.OPEN);
        preOrder.setFreightCost(BigDecimal.valueOf(100.00));
        preOrder.setOtherCosts(BigDecimal.ZERO);

        PreOrderItem existingItem = new PreOrderItem();
        existingItem.setId(201L);
        existingItem.setPreOrder(preOrder);
        existingItem.setProduct(existingProduct);
        existingItem.setName("Blue Tang");
        existingItem.setType(Type.LIVING);
        existingItem.setSubCategory(SubCategory.MARINE_FISH);
        existingItem.setQuantity(3);
        existingItem.setBaseUnitCost(BigDecimal.valueOf(300.00));
        existingItem.setEffectiveUnitCost(BigDecimal.valueOf(300.00));
        existingItem.setSalePrice(BigDecimal.valueOf(650.00));

        PreOrderItem newItem = new PreOrderItem();
        newItem.setId(202L);
        newItem.setPreOrder(preOrder);
        newItem.setProduct(null); // Ainda não existe no catálogo!
        newItem.setName("Coral Torch Dragon Soul");
        newItem.setType(Type.LIVING);
        newItem.setSubCategory(SubCategory.CORAL);
        newItem.setImageSlug("/api/pre-orders/items/202/image?v=123");
        newItem.setQuantity(2);
        newItem.setBaseUnitCost(BigDecimal.valueOf(500.00));
        newItem.setEffectiveUnitCost(BigDecimal.valueOf(500.00));
        newItem.setSalePrice(BigDecimal.valueOf(990.00));

        preOrder.setItems(new ArrayList<>(List.of(existingItem, newItem)));

        Product createdCoral = activeProduct(99L, "Coral Torch Dragon Soul", 0, BigDecimal.valueOf(526.32), BigDecimal.valueOf(990.00));
        ProductResponseDTO createdCoralDto = new ProductResponseDTO(createdCoral);

        InboundShipmentResponseDTO shipmentDto = new InboundShipmentResponseDTO(new InboundShipment());
        shipmentDto.setId(77L);

        when(preOrderRepository.findByIdWithDetails(20L)).thenReturn(Optional.of(preOrder));
        when(productRepository.findById(5L)).thenReturn(Optional.of(existingProduct));
        when(productRepository.findFirstByNormalizedNameAndActiveTrue("coral torch dragon soul")).thenReturn(Optional.empty());
        when(productService.create(any(CreateProductRequest.class))).thenReturn(createdCoralDto);
        when(productRepository.findById(99L)).thenReturn(Optional.of(createdCoral));
        when(inboundShipmentService.create(any(CreateInboundShipmentRequest.class))).thenReturn(shipmentDto);
        when(inboundShipmentService.complete(77L)).thenReturn(shipmentDto);
        when(preOrderRepository.save(any(PreOrder.class))).thenAnswer(inv -> inv.getArgument(0));

        // Conferência na chegada: 1 Blue Tang morreu no caminho (chegaram 2 em vez de 3)
        CreatePreOrderItemRequest conferredItem1 = new CreatePreOrderItemRequest();
        conferredItem1.setId(201L);
        conferredItem1.setProductId(5L);
        conferredItem1.setName("Blue Tang");
        conferredItem1.setType(Type.LIVING);
        conferredItem1.setSubCategory(SubCategory.MARINE_FISH);
        conferredItem1.setQuantity(2);
        conferredItem1.setBaseUnitCost(BigDecimal.valueOf(300.00));
        conferredItem1.setSalePrice(BigDecimal.valueOf(650.00));

        CreatePreOrderItemRequest conferredItem2 = new CreatePreOrderItemRequest();
        conferredItem2.setId(202L);
        conferredItem2.setName("Coral Torch Dragon Soul");
        conferredItem2.setType(Type.LIVING);
        conferredItem2.setSubCategory(SubCategory.CORAL);
        conferredItem2.setQuantity(2);
        conferredItem2.setBaseUnitCost(BigDecimal.valueOf(500.00));
        conferredItem2.setSalePrice(BigDecimal.valueOf(990.00));

        ConvertPreOrderRequest reviewReq = new ConvertPreOrderRequest();
        reviewReq.setShipmentDate(LocalDate.of(2026, 12, 12));
        reviewReq.setFreightCost(BigDecimal.valueOf(120.00));
        reviewReq.setOtherCosts(BigDecimal.valueOf(40.00));
        reviewReq.setItems(List.of(conferredItem1, conferredItem2));

        PreOrderResponseDTO converted = preOrderService.convertToShipment(20L, reviewReq);

        assertThat(converted.getStatus()).isEqualTo(PreOrderStatus.CONVERTED);
        assertThat(converted.getConvertedShipmentId()).isEqualTo(77L);
        assertThat(converted.getConvertedAt()).isNotNull();

        // Verifica que o produto novo foi criado com estoque 0 e imagem transferida
        ArgumentCaptor<CreateProductRequest> prodCaptor = ArgumentCaptor.forClass(CreateProductRequest.class);
        verify(productService).create(prodCaptor.capture());
        assertThat(prodCaptor.getValue().getQuantity()).isEqualTo(0);
        assertThat(prodCaptor.getValue().getSalePrice()).isEqualByComparingTo("990.00");
        verify(preOrderItemImageService).copyImageToProductIfPresent(eq(202L), eq(createdCoral));

        // Verifica que a remessa real foi criada com quantidades conferidas (2 e 2) e efetivada
        ArgumentCaptor<CreateInboundShipmentRequest> shipCaptor = ArgumentCaptor.forClass(CreateInboundShipmentRequest.class);
        verify(inboundShipmentService).create(shipCaptor.capture());
        assertThat(shipCaptor.getValue().getFreightCost()).isEqualByComparingTo("120.00");
        assertThat(shipCaptor.getValue().getOtherCosts()).isEqualByComparingTo("40.00");
        assertThat(shipCaptor.getValue().getItems()).hasSize(2);
        assertThat(shipCaptor.getValue().getItems().get(0).getQuantity()).isEqualTo(2);
        assertThat(shipCaptor.getValue().getItems().get(1).getProductId()).isEqualTo(99L);
        verify(inboundShipmentService).complete(77L);
    }

    @Test
    @DisplayName("Deve impedir conversão duplicada ou alteração de pedido já convertido")
    void shouldRejectConvertingOrEditingAlreadyConvertedPreOrder() {
        PreOrder preOrder = new PreOrder();
        preOrder.setId(30L);
        preOrder.setStatus(PreOrderStatus.CONVERTED);

        when(preOrderRepository.findByIdWithDetails(30L)).thenReturn(Optional.of(preOrder));

        assertThatThrownBy(() -> preOrderService.convertToShipment(30L, null))
                .isInstanceOf(PreOrderAlreadyConvertedException.class);

        CreatePreOrderRequest updateReq = new CreatePreOrderRequest();
        updateReq.setSupplierId(1L);
        assertThatThrownBy(() -> preOrderService.update(30L, updateReq))
                .isInstanceOf(PreOrderAlreadyConvertedException.class);

        assertThatThrownBy(() -> preOrderService.delete(30L))
                .isInstanceOf(PreOrderAlreadyConvertedException.class);
    }

    @Test
    @DisplayName("Deve retornar apenas itens sanitizados de pedidos OPEN para o Catálogo de Pré-pedidos")
    void shouldReturnSanitizedOpenCatalogItems() {
        Supplier supplier = activeSupplier(1L, "Fornecedor Secreto");
        PreOrder openOrder = new PreOrder();
        openOrder.setId(40L);
        openOrder.setTitle("Chegada Sexta");
        openOrder.setSupplier(supplier);
        openOrder.setExpectedArrivalDate(LocalDate.of(2026, 12, 15));
        openOrder.setStatus(PreOrderStatus.OPEN);

        PreOrderItem item = new PreOrderItem();
        item.setId(401L);
        item.setPreOrder(openOrder);
        item.setName("Hammer Gold");
        item.setType(Type.LIVING);
        item.setSubCategory(SubCategory.CORAL);
        item.setQuantity(5);
        item.setBaseUnitCost(BigDecimal.valueOf(100));
        item.setEffectiveUnitCost(BigDecimal.valueOf(120));
        item.setSalePrice(BigDecimal.valueOf(299.90));
        openOrder.setItems(List.of(item));

        when(preOrderRepository.findByStatusWithDetails(PreOrderStatus.OPEN)).thenReturn(List.of(openOrder));

        List<ClientPreOrderItemDTO> catalogItems = preOrderService.findOpenCatalogItems(null);

        assertThat(catalogItems).hasSize(1);
        assertThat(catalogItems.get(0).getName()).isEqualTo("Hammer Gold");
        assertThat(catalogItems.get(0).getPreOrderTitle()).isEqualTo("Chegada Sexta");
        assertThat(catalogItems.get(0).getSalePrice()).isEqualByComparingTo("299.90");
        assertThat(catalogItems.get(0).getExpectedArrivalDate()).isEqualTo(LocalDate.of(2026, 12, 15));
    }

    @Test
    @DisplayName("Deve impedir criação de pedido sem itens")
    void shouldRejectPreOrderWithoutItems() {
        Supplier supplier = activeSupplier(1L, "AquaImports");
        CreatePreOrderRequest req = new CreatePreOrderRequest();
        req.setSupplierId(1L);
        req.setItems(List.of());

        when(supplierRepository.findById(1L)).thenReturn(Optional.of(supplier));

        assertThatThrownBy(() -> preOrderService.create(req))
                .isInstanceOf(InvalidPreOrderException.class)
                .hasMessageContaining("pelo menos um item");
    }
}
