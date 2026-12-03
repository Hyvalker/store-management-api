package com.hyvalker.storemanagementapi.service;

import com.hyvalker.storemanagementapi.dto.CreateSupplierRequest;
import com.hyvalker.storemanagementapi.dto.SupplierResponseDTO;
import com.hyvalker.storemanagementapi.dto.UpdateSupplierRequest;
import com.hyvalker.storemanagementapi.exception.InvalidSupplierException;
import com.hyvalker.storemanagementapi.exception.SupplierNotFoundException;
import com.hyvalker.storemanagementapi.model.Supplier;
import com.hyvalker.storemanagementapi.repository.SupplierRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SupplierServiceTest {

    @Mock
    private SupplierRepository supplierRepository;

    @InjectMocks
    private SupplierService supplierService;

    @Test
    @DisplayName("Deve cadastrar fornecedor válido com sucesso")
    void shouldCreateSupplierSuccessfully() {
        CreateSupplierRequest request = new CreateSupplierRequest();
        request.setName("  AquaImports   Distribuidora  ");
        request.setDocument("12.345.678/0001-90");
        request.setPhone("(11) 99999-8888");
        request.setEmail("vendas@aquaimports.com.br");
        request.setNotes("Envio aéreo terça e quinta");

        when(supplierRepository.existsByDocumentAndActiveTrue("12.345.678/0001-90")).thenReturn(false);
        when(supplierRepository.save(any(Supplier.class))).thenAnswer(inv -> {
            Supplier s = inv.getArgument(0);
            s.setId(1L);
            return s;
        });

        SupplierResponseDTO result = supplierService.create(request);

        assertThat(result.getId()).isEqualTo(1L);
        assertThat(result.getName()).isEqualTo("AquaImports Distribuidora");
        assertThat(result.getDocument()).isEqualTo("12.345.678/0001-90");
        assertThat(result.getActive()).isTrue();
    }

    @Test
    @DisplayName("Deve falhar ao cadastrar fornecedor com CNPJ/CPF já existente em fornecedor ativo")
    void shouldFailOnDuplicateDocument() {
        CreateSupplierRequest request = new CreateSupplierRequest();
        request.setName("Fornecedor Duplicado");
        request.setDocument("12.345.678/0001-90");

        when(supplierRepository.existsByDocumentAndActiveTrue("12.345.678/0001-90")).thenReturn(true);

        assertThatThrownBy(() -> supplierService.create(request))
                .isInstanceOf(InvalidSupplierException.class)
                .hasMessageContaining("CNPJ/CPF");
    }

    @Test
    @DisplayName("Deve atualizar fornecedor existente")
    void shouldUpdateSupplier() {
        Supplier existing = new Supplier();
        existing.setId(5L);
        existing.setName("Antigo Nome");
        existing.setActive(true);

        UpdateSupplierRequest request = new UpdateSupplierRequest();
        request.setName("Novo Nome Ltda");
        request.setDocument("98.765.432/0001-10");
        request.setPhone("(21) 98888-7777");

        when(supplierRepository.findById(5L)).thenReturn(Optional.of(existing));
        when(supplierRepository.existsByDocumentAndIdNotAndActiveTrue("98.765.432/0001-10", 5L)).thenReturn(false);
        when(supplierRepository.save(any(Supplier.class))).thenAnswer(inv -> inv.getArgument(0));

        SupplierResponseDTO updated = supplierService.update(5L, request);

        assertThat(updated.getName()).isEqualTo("Novo Nome Ltda");
        assertThat(updated.getDocument()).isEqualTo("98.765.432/0001-10");
    }

    @Test
    @DisplayName("Deve desativar e reativar fornecedor")
    void shouldDeactivateAndReactivateSupplier() {
        Supplier supplier = new Supplier();
        supplier.setId(2L);
        supplier.setName("Reef Brasil");
        supplier.setActive(true);

        when(supplierRepository.findById(2L)).thenReturn(Optional.of(supplier));
        when(supplierRepository.save(any(Supplier.class))).thenAnswer(inv -> inv.getArgument(0));

        supplierService.deactivate(2L);
        assertThat(supplier.getActive()).isFalse();

        SupplierResponseDTO reactivated = supplierService.reactivate(2L);
        assertThat(reactivated.getActive()).isTrue();
    }

    @Test
    @DisplayName("Deve lançar SupplierNotFoundException ao desativar fornecedor inexistente")
    void shouldThrowWhenSupplierNotFound() {
        when(supplierRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> supplierService.deactivate(99L))
                .isInstanceOf(SupplierNotFoundException.class);
    }

    @Test
    @DisplayName("Deve listar apenas ativos quando includeInactive=false")
    void shouldListOnlyActiveByDefault() {
        Supplier s = new Supplier();
        s.setId(1L);
        s.setName("Ativo");
        s.setActive(true);

        when(supplierRepository.findByActiveTrueOrderByNameAsc()).thenReturn(List.of(s));

        List<SupplierResponseDTO> list = supplierService.findAll(false);
        assertThat(list).hasSize(1);
        verify(supplierRepository).findByActiveTrueOrderByNameAsc();
    }
}
