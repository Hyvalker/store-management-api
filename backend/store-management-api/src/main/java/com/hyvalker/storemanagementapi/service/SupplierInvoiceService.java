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

/**
 * Serviço responsável pelo arquivo digital e gestão das notas fiscais de compra (fornecedores),
 * validação de cabeçalhos mágicos (magic bytes de PDF/XML) e extração de mercadorias.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SupplierInvoiceService {

    private final SupplierInvoiceRepository invoiceRepository;
    private final InvoiceParserService invoiceParserService;

    /**
     * Submete um arquivo de nota fiscal (XML ou PDF) ao serviço de extração e parsing automatizado.
     *
     * @param file Arquivo binário enviado via upload.
     * @return DTO com dados de fornecedor, totais e itens extraídos.
     */
    public ParsedInvoiceDTO parseInvoiceFile(MultipartFile file) {
        return invoiceParserService.parse(file);
    }

    /**
     * Valida e arquiva uma nova nota fiscal no repositório de documentos da empresa.
     *
     * @param file          Arquivo físico da nota fiscal (PDF ou XML).
     * @param supplierName  Razão social ou nome fantasia do fornecedor.
     * @param supplierCnpj  CNPJ do fornecedor.
     * @param invoiceNumber Número da nota fiscal.
     * @param invoiceSeries Série da nota fiscal.
     * @param accessKey     Chave de acesso de 44 dígitos.
     * @param issueDate     Data de emissão.
     * @param totalAmount   Valor total da nota.
     * @param notes         Anotações internas.
     * @param itemsJson     JSON contendo a lista dos itens faturados.
     * @return DTO com os metadados da nota arquivada.
     * @throws IOException Se houver falha de leitura dos bytes do arquivo.
     */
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
        byte[] bytes = file.getBytes();

        String fileType;
        String contentType;
        if (lowerName.endsWith(".xml") || (file.getContentType() != null && file.getContentType().toLowerCase().contains("xml"))) {
            validateXmlMagicBytes(bytes);
            fileType = "XML";
            contentType = "application/xml";
        } else if (lowerName.endsWith(".pdf") || (file.getContentType() != null && file.getContentType().toLowerCase().contains("pdf"))) {
            validatePdfMagicBytes(bytes);
            fileType = "PDF";
            contentType = "application/pdf";
        } else {
            throw new IllegalArgumentException("Formato de arquivo não permitido. Envie apenas notas fiscais em formato PDF ou XML.");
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
                .fileData(bytes)
                .itemsSummary(itemsJson)
                .notes(notes != null ? notes.trim() : null)
                .build();

        SupplierInvoice saved = invoiceRepository.save(invoice);
        log.info("Nota fiscal ID {} salva com sucesso. Fornecedor: {}, Número: {}, Arquivo: {}",
                saved.getId(), saved.getSupplierName(), saved.getInvoiceNumber(), saved.getFileName());

        return new SupplierInvoiceResponseDTO(saved);
    }

    /**
     * Valida se os primeiros bytes do arquivo correspondem ao cabeçalho padrão de um documento PDF (%PDF-).
     */
    private void validatePdfMagicBytes(byte[] bytes) {
        if (bytes == null || bytes.length < 5
                || bytes[0] != '%' || bytes[1] != 'P' || bytes[2] != 'D' || bytes[3] != 'F' || bytes[4] != '-') {
            throw new IllegalArgumentException("O arquivo enviado não possui assinatura válida de documento PDF.");
        }
    }

    /**
     * Valida se os bytes iniciais correspondem a uma estrutura XML legítima (caractere '<' após eventuais espaços ou BOM).
     */
    private void validateXmlMagicBytes(byte[] bytes) {
        if (bytes == null || bytes.length < 5) {
            throw new IllegalArgumentException("O arquivo XML enviado é inválido ou está corrompido.");
        }
        int i = 0;
        // Ignora UTF-8 BOM se presente
        if (bytes.length >= 3 && (bytes[0] & 0xFF) == 0xEF && (bytes[1] & 0xFF) == 0xBB && (bytes[2] & 0xFF) == 0xBF) {
            i = 3;
        }
        while (i < bytes.length && Character.isWhitespace((char) (bytes[i] & 0xFF))) {
            i++;
        }
        if (i >= bytes.length || bytes[i] != '<') {
            throw new IllegalArgumentException("O arquivo enviado não possui estrutura válida de documento XML.");
        }
    }

    /**
     * Lista notas fiscais de compra com suporte a filtros combinados de texto e data de emissão.
     *
     * @param query     Termo de busca (fornecedor, CNPJ ou número da nota).
     * @param startDate Data inicial de emissão.
     * @param endDate   Data final de emissão.
     * @return Lista de notas fiscais encontradas.
     */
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

    /**
     * Retorna os metadados de uma nota fiscal pelo ID.
     *
     * @param id Identificador da nota fiscal.
     * @return DTO com detalhes da nota fiscal.
     * @throws InvoiceNotFoundException Se a nota não existir.
     */
    @Transactional(readOnly = true)
    public SupplierInvoiceResponseDTO getInvoiceById(Long id) {
        SupplierInvoice invoice = invoiceRepository.findById(id)
                .orElseThrow(() -> new InvoiceNotFoundException("Nota fiscal não encontrada com o ID: " + id));
        return new SupplierInvoiceResponseDTO(invoice);
    }

    /**
     * Recupera a entidade completa da nota fiscal, incluindo o array binário de bytes do documento.
     *
     * @param id Identificador da nota fiscal.
     * @return Entidade da nota fiscal.
     * @throws InvoiceNotFoundException Se a nota não existir.
     */
    @Transactional(readOnly = true)
    public SupplierInvoice getInvoiceEntity(Long id) {
        return invoiceRepository.findById(id)
                .orElseThrow(() -> new InvoiceNotFoundException("Nota fiscal não encontrada com o ID: " + id));
    }

    /**
     * Remove uma nota fiscal e seu arquivo digital do banco de dados.
     *
     * @param id Identificador da nota fiscal a excluir.
     * @throws InvoiceNotFoundException Se a nota não existir.
     */
    @Transactional
    public void deleteInvoice(Long id) {
        if (!invoiceRepository.existsById(id)) {
            throw new InvoiceNotFoundException("Nota fiscal não encontrada com o ID: " + id);
        }
        invoiceRepository.deleteById(id);
        log.info("Nota fiscal ID {} removida com sucesso.", id);
    }
}
