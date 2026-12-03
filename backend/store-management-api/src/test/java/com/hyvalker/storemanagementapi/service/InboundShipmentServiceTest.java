package com.hyvalker.storemanagementapi.service;

import com.hyvalker.storemanagementapi.dto.CreateInboundShipmentItemRequest;
import com.hyvalker.storemanagementapi.dto.CreateInboundShipmentRequest;
import com.hyvalker.storemanagementapi.dto.InboundShipmentResponseDTO;
import com.hyvalker.storemanagementapi.exception.InboundShipmentAlreadyCompletedException;
import com.hyvalker.storemanagementapi.exception.InvalidInboundShipmentException;
import com.hyvalker.storemanagementapi.model.*;
import com.hyvalker.storemanagementapi.repository.InboundShipmentRepository;
import com.hyvalker.storemanagementapi.repository.ProductRepository;
import com.hyvalker.storemanagementapi.repository.SupplierRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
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
class InboundShipmentServiceTest {

    @Mock
    private InboundShipmentRepository shipmentRepository;

    @Mock
    private SupplierRepository supplierRepository;

    @Mock
    private ProductRepository productRepository;

    @Mock
    private StockMovementService stockMovementService;

    @InjectMocks
    private InboundShipmentService shipmentService;

    private Supplier createSupplier(Long id, String name) {
        Supplier s = new Supplier();
        s.setId(id);
        s.setName(name);
        s.setActive(true);
        return s;
    }

    private Product createProduct(Long id, String name, int qty, String cost, String sale) {
        Product p = new Product();
        p.setId(id);
        p.setName(name);
        p.setType(Type.LIVING);
        p.setQuantity(qty);
        p.setCostPrice(new BigDecimal(cost));
        p.setSalePrice(new BigDecimal(sale));
        p.setActive(true);
        return p;
    }

    @Test
    @DisplayName("Deve calcular corretamente o rateio proporcional ao valor (pró-rata) de frete e outros custos")
    void shouldCalculateProportionalAllocationAccurately() {
        Supplier supplier = createSupplier(1L, "AquaImports");
        Product p1 = createProduct(10L, "Peixe-palhaço Comum (Amphiprion ocellaris)", 5, "10.00", "25.00");
        Product p2 = createProduct(20L, "Yellow Tang (Zebrasoma flavescens)", 2, "50.00", "120.00");

        // Item 1: 10 un * R$ 10,00 = R$ 100,00 (Peso = 100 / 200 = 0.5)
        // Item 2:  2 un * R$ 50,00 = R$ 100,00 (Peso = 100 / 200 = 0.5)
        // Produtos Total = R$ 200,00 | Frete = R$ 30,00 | Outros = R$ 10,00 | Extra = R$ 40,00 | Total = R$ 240,00
        // Item 1: Extra = 40 * 0.5 = 20,00 -> Extra/un = 2,00 -> Custo Efetivo = 10,00 + 2,00 = R$ 12,00
        // Item 2: Extra = 40 * 0.5 = 20,00 -> Extra/un = 10,00 -> Custo Efetivo = 50,00 + 10,00 = R$ 60,00
        CreateInboundShipmentItemRequest item1 = new CreateInboundShipmentItemRequest();
        item1.setProductId(10L);
        item1.setQuantity(10);
        item1.setBaseUnitCost(new BigDecimal("10.00"));

        CreateInboundShipmentItemRequest item2 = new CreateInboundShipmentItemRequest();
        item2.setProductId(20L);
        item2.setQuantity(2);
        item2.setBaseUnitCost(new BigDecimal("50.00"));
        item2.setSuggestedSalePrice(new BigDecimal("140.00"));

        CreateInboundShipmentRequest request = new CreateInboundShipmentRequest();
        request.setSupplierId(1L);
        request.setShipmentDate(LocalDate.of(2026, 11, 29));
        request.setFreightCost(new BigDecimal("30.00"));
        request.setOtherCosts(new BigDecimal("10.00"));
        request.setItems(List.of(item1, item2));

        when(supplierRepository.findById(1L)).thenReturn(Optional.of(supplier));
        when(productRepository.findById(10L)).thenReturn(Optional.of(p1));
        when(productRepository.findById(20L)).thenReturn(Optional.of(p2));
        when(shipmentRepository.save(any(InboundShipment.class))).thenAnswer(inv -> {
            InboundShipment s = inv.getArgument(0);
            s.setId(100L);
            return s;
        });

        InboundShipmentResponseDTO response = shipmentService.create(request);

        assertThat(response.getStatus()).isEqualTo(InboundShipmentStatus.PENDING);
        assertThat(response.getProductsTotal()).isEqualByComparingTo("200.00");
        assertThat(response.getFreightCost()).isEqualByComparingTo("30.00");
        assertThat(response.getOtherCosts()).isEqualByComparingTo("10.00");
        assertThat(response.getTotalAmount()).isEqualByComparingTo("240.00");

        assertThat(response.getItems()).hasSize(2);
        assertThat(response.getItems().get(0).getEffectiveUnitCost()).isEqualByComparingTo("12.00");
        assertThat(response.getItems().get(1).getEffectiveUnitCost()).isEqualByComparingTo("60.00");
        assertThat(response.getItems().get(1).getSuggestedSalePrice()).isEqualByComparingTo("140.00");
    }

    @Test
    @DisplayName("Deve calcular rateio assimétrico corretamente (75% / 25%)")
    void shouldCalculateAsymmetricProportionalAllocation() {
        Supplier supplier = createSupplier(1L, "Reef Import");
        Product cheap = createProduct(1L, "Paguro", 0, "5.00", "15.00");
        Product expensive = createProduct(2L, "Blue Tang", 0, "300.00", "550.00");

        // Item 1: 20 * 5.00 = 100.00 (peso 0.25) -> extra = 200 * 0.25 = 50.00 -> /20 = +2.50 -> efetivo = 7.50
        // Item 2:  1 * 300.00 = 300.00 (peso 0.75) -> extra = 200 * 0.75 = 150.00 -> /1 = +150.00 -> efetivo = 450.00
        CreateInboundShipmentItemRequest i1 = new CreateInboundShipmentItemRequest();
        i1.setProductId(1L);
        i1.setQuantity(20);
        i1.setBaseUnitCost(new BigDecimal("5.00"));

        CreateInboundShipmentItemRequest i2 = new CreateInboundShipmentItemRequest();
        i2.setProductId(2L);
        i2.setQuantity(1);
        i2.setBaseUnitCost(new BigDecimal("300.00"));

        CreateInboundShipmentRequest req = new CreateInboundShipmentRequest();
        req.setSupplierId(1L);
        req.setFreightCost(new BigDecimal("160.00"));
        req.setOtherCosts(new BigDecimal("40.00"));
        req.setItems(List.of(i1, i2));

        when(supplierRepository.findById(1L)).thenReturn(Optional.of(supplier));
        when(productRepository.findById(1L)).thenReturn(Optional.of(cheap));
        when(productRepository.findById(2L)).thenReturn(Optional.of(expensive));
        when(shipmentRepository.save(any(InboundShipment.class))).thenAnswer(inv -> inv.getArgument(0));

        InboundShipmentResponseDTO result = shipmentService.create(req);

        assertThat(result.getProductsTotal()).isEqualByComparingTo("400.00");
        assertThat(result.getTotalAmount()).isEqualByComparingTo("600.00");
        assertThat(result.getItems().get(0).getEffectiveUnitCost()).isEqualByComparingTo("7.50");
        assertThat(result.getItems().get(1).getEffectiveUnitCost()).isEqualByComparingTo("450.00");
    }

    @Test
    @DisplayName("Ao concluir remessa, deve somar estoque, recalcular Custo Médio Ponderado (CMP), atualizar venda opcional e auditar StockMovement")
    void shouldCompleteShipmentUpdatingStockWeightedAverageCostAndOptionalSalePrice() {
        Supplier supplier = createSupplier(1L, "AquaImports");

        // Produto A: estoque atual = 10 un, custo atual = R$ 50,00, venda atual = R$ 100,00
        // Chegando: 10 un a custo base R$ 50,00 + rateio -> supondo sem frete ou com frete:
        // Vamos incluir R$ 200,00 de frete para testar rateio + CMP juntos!
        // Produto A: 10 * 50 = 500 (peso 500/1000 = 0.5) -> extra = 100 -> +10/un -> custo efetivo = 60,00
        // Novo CMP Produto A = ((10 * 50) + (10 * 60)) / (10 + 10) = 1100 / 20 = R$ 55,00
        // Produto A NÃO tem suggestedSalePrice -> mantém venda R$ 100,00; nova margem = (100 - 55)/55 * 100 = 81.82%
        Product productA = createProduct(1L, "Coral Hammer", 10, "50.00", "100.00");

        // Produto B: estoque atual = 0 un, custo atual = R$ 40,00, venda atual = R$ 80,00
        // Chegando: 5 * 100 = 500 (peso 0.5) -> extra = 100 -> +20/un -> custo efetivo = 120,00
        // Novo CMP Produto B = ((0 * 40) + (5 * 120)) / (0 + 5) = R$ 120,00
        // Produto B TEM suggestedSalePrice = R$ 240,00 -> venda atualizada para 240,00; nova margem = 100.00%
        Product productB = createProduct(2L, "Anêmona BTA", 0, "40.00", "80.00");

        InboundShipment shipment = new InboundShipment();
        shipment.setId(7L);
        shipment.setSupplier(supplier);
        shipment.setShipmentDate(LocalDate.of(2026, 11, 29));
        shipment.setFreightCost(new BigDecimal("150.00"));
        shipment.setOtherCosts(new BigDecimal("50.00"));
        shipment.setStatus(InboundShipmentStatus.PENDING);

        InboundShipmentItem itemA = new InboundShipmentItem();
        itemA.setId(1L);
        itemA.setShipment(shipment);
        itemA.setProduct(productA);
        itemA.setQuantity(10);
        itemA.setBaseUnitCost(new BigDecimal("50.00"));
        itemA.setEffectiveUnitCost(new BigDecimal("60.00"));
        itemA.setSuggestedSalePrice(null);

        InboundShipmentItem itemB = new InboundShipmentItem();
        itemB.setId(2L);
        itemB.setShipment(shipment);
        itemB.setProduct(productB);
        itemB.setQuantity(5);
        itemB.setBaseUnitCost(new BigDecimal("100.00"));
        itemB.setEffectiveUnitCost(new BigDecimal("120.00"));
        itemB.setSuggestedSalePrice(new BigDecimal("240.00"));

        shipment.setItems(new ArrayList<>(List.of(itemA, itemB)));

        when(shipmentRepository.findByIdWithDetails(7L)).thenReturn(Optional.of(shipment));
        when(productRepository.findByIdWithLock(1L)).thenReturn(Optional.of(productA));
        when(productRepository.findByIdWithLock(2L)).thenReturn(Optional.of(productB));
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));
        when(shipmentRepository.save(any(InboundShipment.class))).thenAnswer(inv -> inv.getArgument(0));

        InboundShipmentResponseDTO completed = shipmentService.complete(7L);

        assertThat(completed.getStatus()).isEqualTo(InboundShipmentStatus.COMPLETED);
        assertThat(completed.getCompletedAt()).isNotNull();

        // Verifica Produto A
        assertThat(productA.getQuantity()).isEqualTo(20);
        assertThat(productA.getCostPrice()).isEqualByComparingTo("55.00");
        assertThat(productA.getSalePrice()).isEqualByComparingTo("100.00");
        assertThat(productA.getProfitMargin()).isEqualByComparingTo("81.82");

        // Verifica Produto B
        assertThat(productB.getQuantity()).isEqualTo(5);
        assertThat(productB.getCostPrice()).isEqualByComparingTo("120.00");
        assertThat(productB.getSalePrice()).isEqualByComparingTo("240.00");
        assertThat(productB.getProfitMargin()).isEqualByComparingTo("100.00");

        // Verifica auditoria em StockMovement
        verify(stockMovementService).createEntry(
                eq(productA),
                eq(10),
                eq(new BigDecimal("60.00")),
                eq(new BigDecimal("100.00")),
                eq(new BigDecimal("81.82")),
                eq("Remessa #7 - AquaImports")
        );
        verify(stockMovementService).createEntry(
                eq(productB),
                eq(5),
                eq(new BigDecimal("120.00")),
                eq(new BigDecimal("240.00")),
                eq(new BigDecimal("100.00")),
                eq("Remessa #7 - AquaImports")
        );
    }

    @Test
    @DisplayName("Deve impedir conclusão duplicada de remessa já concluída")
    void shouldRejectCompletingAlreadyCompletedShipment() {
        InboundShipment shipment = new InboundShipment();
        shipment.setId(10L);
        shipment.setStatus(InboundShipmentStatus.COMPLETED);

        when(shipmentRepository.findByIdWithDetails(10L)).thenReturn(Optional.of(shipment));

        assertThatThrownBy(() -> shipmentService.complete(10L))
                .isInstanceOf(InboundShipmentAlreadyCompletedException.class);
    }

    @Test
    @DisplayName("Deve impedir edição e exclusão de remessa já concluída")
    void shouldRejectEditingOrDeletingCompletedShipment() {
        InboundShipment shipment = new InboundShipment();
        shipment.setId(11L);
        shipment.setStatus(InboundShipmentStatus.COMPLETED);

        when(shipmentRepository.findByIdWithDetails(11L)).thenReturn(Optional.of(shipment));
        when(shipmentRepository.findById(11L)).thenReturn(Optional.of(shipment));

        CreateInboundShipmentRequest req = new CreateInboundShipmentRequest();
        req.setSupplierId(1L);

        assertThatThrownBy(() -> shipmentService.update(11L, req))
                .isInstanceOf(InboundShipmentAlreadyCompletedException.class);

        assertThatThrownBy(() -> shipmentService.delete(11L))
                .isInstanceOf(InboundShipmentAlreadyCompletedException.class);
    }

    @Test
    @DisplayName("Deve falhar ao criar remessa sem itens")
    void shouldRejectShipmentWithoutItems() {
        Supplier supplier = createSupplier(1L, "AquaImports");
        CreateInboundShipmentRequest req = new CreateInboundShipmentRequest();
        req.setSupplierId(1L);
        req.setItems(List.of());

        when(supplierRepository.findById(1L)).thenReturn(Optional.of(supplier));

        assertThatThrownBy(() -> shipmentService.create(req))
                .isInstanceOf(InvalidInboundShipmentException.class)
                .hasMessageContaining("pelo menos um item");
    }
}
