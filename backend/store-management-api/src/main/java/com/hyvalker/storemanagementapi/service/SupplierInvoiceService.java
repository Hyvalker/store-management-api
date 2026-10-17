package com.hyvalker.storemanagementapi.service;

import com.hyvalker.storemanagementapi.dto.ParsedInvoiceDTO;
import com.hyvalker.storemanagementapi.dto.SupplierInvoiceResponseDTO;
import com.hyvalker.storemanagementapi.exception.InvoiceNotFoundException;
import com.hyvalker.storemanagementapi.model.SupplierInvoice;
import com.hyvalker.storemanagementapi.repository.SupplierInvoiceRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class SupplierInvoiceService {

    private final SupplierInvoiceRepository invoiceRepository;
    private final InvoiceParserService invoiceParserService;

    public ParsedInvoiceDTO parseInvoiceFile(MultipartFile file) {
        return invoiceParserService.parse(file);
    }

    @Transactional
    public SupplierInvoiceResponseDTO saveInvoice(
            MultipartFile file,
            String supplierName,
            String supplierCnpj,
            String invoiceNumber,
            String invoiceSeries,
            String accessKey,
            LocalDate issueDate,
            BigDecimal totalAmount,
            String notes,
            String itemsJson
    ) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("O arquivo da nota fiscal (PDF ou XML) é obrigatório.");
        }
        if (supplierName == null || supplierName.isBlank()) {
            throw new IllegalArgumentException("O nome do fornecedor é obrigatório.");
        }

        String originalFilename = file.getOriginalFilename() != null ? file.getOriginalFilename() : "nota_fiscal";
        String lowerName = originalFilename.toLowerCase();
        String fileType = "OUTRO";
        if (lowerName.endsWith(".xml") || (file.getContentType() != null && file.getContentType().contains("xml"))) {
            fileType = "XML";
        } else if (lowerName.endsWith(".pdf") || (file.getContentType() != null && file.getContentType().contains("pdf"))) {
            fileType = "PDF";
        }

        String contentType = file.getContentType();
        if (contentType == null || contentType.isBlank()) {
            contentType = "XML".equalsIgnoreCase(fileType) ? "application/xml" : "application/pdf";
        }

        SupplierInvoice invoice = SupplierInvoice.builder()
                .supplierName(supplierName.trim())
                .supplierCnpj(supplierCnpj != null ? supplierCnpj.trim() : null)
                .invoiceNumber(invoiceNumber != null ? invoiceNumber.trim() : null)
                .invoiceSeries(invoiceSeries != null ? invoiceSeries.trim() : null)
                .accessKey(accessKey != null ? accessKey.replaceAll("\\s+", "") : null)
                .issueDate(issueDate)
                .totalAmount(totalAmount)
                .fileName(originalFilename)
                .fileType(fileType)
                .contentType(contentType)
                .fileSize(file.getSize())
                .fileData(file.getBytes())
                .itemsSummary(itemsJson)
                .notes(notes != null ? notes.trim() : null)
                .build();

        SupplierInvoice saved = invoiceRepository.save(invoice);
        log.info("Nota fiscal ID {} salva com sucesso. Fornecedor: {}, Número: {}, Arquivo: {}",
                saved.getId(), saved.getSupplierName(), saved.getInvoiceNumber(), saved.getFileName());

        return new SupplierInvoiceResponseDTO(saved);
    }

    @Transactional(readOnly = true)
    public List<SupplierInvoiceResponseDTO> listInvoices(String query, LocalDate startDate, LocalDate endDate) {
        List<SupplierInvoice> list;
        if ((query == null || query.isBlank()) && startDate == null && endDate == null) {
            list = invoiceRepository.findAllByOrderByIssueDateDescCreatedAtDesc();
        } else {
            String sanitizedQuery = (query != null && !query.isBlank()) ? query.trim() : null;
            list = invoiceRepository.searchInvoices(sanitizedQuery, startDate, endDate);
        }
        return list.stream().map(SupplierInvoiceResponseDTO::new).toList();
    }

    @Transactional(readOnly = true)
    public SupplierInvoiceResponseDTO getInvoiceById(Long id) {
        SupplierInvoice invoice = invoiceRepository.findById(id)
                .orElseThrow(() -> new InvoiceNotFoundException("Nota fiscal não encontrada com o ID: " + id));
        return new SupplierInvoiceResponseDTO(invoice);
    }

    @Transactional(readOnly = true)
    public SupplierInvoice getInvoiceEntity(Long id) {
        return invoiceRepository.findById(id)
                .orElseThrow(() -> new InvoiceNotFoundException("Nota fiscal não encontrada com o ID: " + id));
    }

    @Transactional
    public void deleteInvoice(Long id) {
        if (!invoiceRepository.existsById(id)) {
            throw new InvoiceNotFoundException("Nota fiscal não encontrada com o ID: " + id);
        }
        invoiceRepository.deleteById(id);
        log.info("Nota fiscal ID {} removida com sucesso.", id);
    }
}
