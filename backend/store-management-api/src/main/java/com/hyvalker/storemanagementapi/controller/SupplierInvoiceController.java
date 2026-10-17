package com.hyvalker.storemanagementapi.controller;

import com.hyvalker.storemanagementapi.dto.ParsedInvoiceDTO;
import com.hyvalker.storemanagementapi.dto.SupplierInvoiceResponseDTO;
import com.hyvalker.storemanagementapi.model.SupplierInvoice;
import com.hyvalker.storemanagementapi.service.SupplierInvoiceService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;

@Tag(name = "Supplier Invoices", description = "Endpoints para gerenciamento e arquivo interno de notas fiscais de entrada (compra de mercadorias).")
@RestController
@RequestMapping("/supplier-invoices")
@RequiredArgsConstructor
public class SupplierInvoiceController {

    private final SupplierInvoiceService invoiceService;

    @Operation(summary = "Analisa um arquivo de NF-e (XML ou PDF) e extrai automaticamente os dados.")
    @PostMapping(value = "/parse", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ParsedInvoiceDTO> parseInvoice(@RequestParam("file") MultipartFile file) {
        ParsedInvoiceDTO parsed = invoiceService.parseInvoiceFile(file);
        return ResponseEntity.ok(parsed);
    }

    @Operation(summary = "Salva uma nota fiscal de entrada no arquivo interno do sistema.")
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<SupplierInvoiceResponseDTO> createInvoice(
            @RequestParam("file") MultipartFile file,
            @RequestParam("supplierName") String supplierName,
            @RequestParam(value = "supplierCnpj", required = false) String supplierCnpj,
            @RequestParam(value = "invoiceNumber", required = false) String invoiceNumber,
            @RequestParam(value = "invoiceSeries", required = false) String invoiceSeries,
            @RequestParam(value = "accessKey", required = false) String accessKey,
            @RequestParam(value = "issueDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate issueDate,
            @RequestParam(value = "totalAmount", required = false) BigDecimal totalAmount,
            @RequestParam(value = "notes", required = false) String notes,
            @RequestParam(value = "itemsJson", required = false) String itemsJson
    ) throws IOException {
        SupplierInvoiceResponseDTO response = invoiceService.saveInvoice(
                file,
                supplierName,
                supplierCnpj,
                invoiceNumber,
                invoiceSeries,
                accessKey,
                issueDate,
                totalAmount,
                notes,
                itemsJson
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @Operation(summary = "Lista ou pesquisa notas fiscais de entrada armazenadas.")
    @GetMapping
    public ResponseEntity<List<SupplierInvoiceResponseDTO>> listInvoices(
            @RequestParam(value = "query", required = false) String query,
            @RequestParam(value = "startDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(value = "endDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        List<SupplierInvoiceResponseDTO> invoices = invoiceService.listInvoices(query, startDate, endDate);
        return ResponseEntity.ok(invoices);
    }

    @Operation(summary = "Obtém os detalhes cadastrais de uma nota fiscal de entrada.")
    @GetMapping("/{id}")
    public ResponseEntity<SupplierInvoiceResponseDTO> getInvoice(@PathVariable("id") Long id) {
        SupplierInvoiceResponseDTO response = invoiceService.getInvoiceById(id);
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "Baixa ou visualiza o arquivo original (PDF ou XML) da nota fiscal.")
    @GetMapping("/{id}/download")
    public ResponseEntity<byte[]> downloadInvoiceFile(
            @PathVariable("id") Long id,
            @RequestParam(value = "download", defaultValue = "false") boolean forceDownload
    ) {
        SupplierInvoice invoice = invoiceService.getInvoiceEntity(id);

        String dispositionType = forceDownload ? "attachment" : "inline";
        String encodedFilename = URLEncoder.encode(invoice.getFileName(), StandardCharsets.UTF_8).replace("+", "%20");

        HttpHeaders headers = new HttpHeaders();
        headers.set(HttpHeaders.CONTENT_TYPE, invoice.getContentType());
        headers.set(HttpHeaders.CONTENT_DISPOSITION, dispositionType + "; filename*=UTF-8''" + encodedFilename);
        if (invoice.getFileSize() != null) {
            headers.setContentLength(invoice.getFileSize());
        }

        return new ResponseEntity<>(invoice.getFileData(), headers, HttpStatus.OK);
    }

    @Operation(summary = "Exclui uma nota fiscal do arquivo do sistema.")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteInvoice(@PathVariable("id") Long id) {
        invoiceService.deleteInvoice(id);
        return ResponseEntity.noContent().build();
    }
}
