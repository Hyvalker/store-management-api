package com.hyvalker.storemanagementapi.service;

import com.hyvalker.storemanagementapi.dto.CreateSupplierRequest;
import com.hyvalker.storemanagementapi.dto.SupplierResponseDTO;
import com.hyvalker.storemanagementapi.dto.UpdateSupplierRequest;
import com.hyvalker.storemanagementapi.exception.InvalidSupplierException;
import com.hyvalker.storemanagementapi.exception.SupplierNotFoundException;
import com.hyvalker.storemanagementapi.model.Supplier;
import com.hyvalker.storemanagementapi.repository.SupplierRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

/**
 * Serviço responsável pelo gerenciamento cadastral de fornecedores da loja.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SupplierService {

    private final SupplierRepository supplierRepository;

    public List<SupplierResponseDTO> findAll(boolean includeInactive) {
        List<Supplier> suppliers = includeInactive
                ? supplierRepository.findAllByOrderByNameAsc()
                : supplierRepository.findByActiveTrueOrderByNameAsc();

        return suppliers.stream()
                .map(SupplierResponseDTO::new)
                .toList();
    }

    public Optional<SupplierResponseDTO> findById(Long id) {
        return supplierRepository.findById(id)
                .map(SupplierResponseDTO::new);
    }

    @Transactional
    public SupplierResponseDTO create(CreateSupplierRequest request) {
        String name = sanitizeRequiredName(request.getName());
        String document = sanitizeOptional(request.getDocument());

        if (document != null && supplierRepository.existsByDocumentAndActiveTrue(document)) {
            throw new InvalidSupplierException("Já existe um fornecedor ativo cadastrado com este CNPJ/CPF.");
        }

        Supplier supplier = new Supplier();
        supplier.setName(name);
        supplier.setDocument(document);
        supplier.setPhone(sanitizeOptional(request.getPhone()));
        supplier.setEmail(sanitizeOptional(request.getEmail()));
        supplier.setNotes(sanitizeOptional(request.getNotes()));
        supplier.setActive(true);

        Supplier saved = supplierRepository.save(supplier);
        return new SupplierResponseDTO(saved);
    }

    @Transactional
    public SupplierResponseDTO update(Long id, UpdateSupplierRequest request) {
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new SupplierNotFoundException("Fornecedor não encontrado."));

        String name = sanitizeRequiredName(request.getName());
        String document = sanitizeOptional(request.getDocument());

        if (document != null && supplierRepository.existsByDocumentAndIdNotAndActiveTrue(document, id)) {
            throw new InvalidSupplierException("Já existe outro fornecedor ativo cadastrado com este CNPJ/CPF.");
        }

        supplier.setName(name);
        supplier.setDocument(document);
        supplier.setPhone(sanitizeOptional(request.getPhone()));
        supplier.setEmail(sanitizeOptional(request.getEmail()));
        supplier.setNotes(sanitizeOptional(request.getNotes()));

        Supplier saved = supplierRepository.save(supplier);
        return new SupplierResponseDTO(saved);
    }

    @Transactional
    public void deactivate(Long id) {
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new SupplierNotFoundException("Fornecedor não encontrado."));

        supplier.setActive(false);
        supplierRepository.save(supplier);
    }

    @Transactional
    public SupplierResponseDTO reactivate(Long id) {
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new SupplierNotFoundException("Fornecedor não encontrado."));

        if (Boolean.TRUE.equals(supplier.getActive())) {
            throw new InvalidSupplierException("O fornecedor já está ativo.");
        }

        if (supplier.getDocument() != null
                && supplierRepository.existsByDocumentAndIdNotAndActiveTrue(supplier.getDocument(), id)) {
            throw new InvalidSupplierException("Já existe outro fornecedor ativo com o mesmo CNPJ/CPF.");
        }

        supplier.setActive(true);
        Supplier saved = supplierRepository.save(supplier);
        return new SupplierResponseDTO(saved);
    }

    private String sanitizeRequiredName(String name) {
        if (name == null || name.isBlank()) {
            throw new InvalidSupplierException("O nome do fornecedor é obrigatório.");
        }
        return name.trim().replaceAll("\\s+", " ");
    }

    private String sanitizeOptional(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
