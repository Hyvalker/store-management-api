package com.hyvalker.storemanagementapi.controller;

import com.hyvalker.storemanagementapi.dto.ParsedInvoiceDTO;
import com.hyvalker.storemanagementapi.dto.SupplierInvoiceResponseDTO;
import com.hyvalker.storemanagementapi.exception.ApiError;
import com.hyvalker.storemanagementapi.model.SupplierInvoice;
import com.hyvalker.storemanagementapi.service.SupplierInvoiceService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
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

/**
 * Controller responsável pelo recebimento, parsing automatizado, armazenamento físico
 * e arquivo digital de notas fiscais de entrada (compras de fornecedores).
 */
@Tag(name = "Supplier Invoices", description = "Endpoints para gerenciamento e arquivo interno de notas fiscais de entrada (compra de mercadorias).")
@RestController
@RequestMapping("/supplier-invoices")
@RequiredArgsConstructor
public class SupplierInvoiceController {

    private final SupplierInvoiceService invoiceService;

    /**
     * Analisa um arquivo de NF-e (XML oficial ou DANFE em PDF) e extrai automaticamente
     * dados como emitente, CNPJ, número, chave de acesso, totais e itens da compra.
     *
     * @param file Arquivo XML ou PDF da nota fiscal.
     * @return DTO contendo os dados extraídos automaticamente.
     */
    @Operation(
            summary = "Analisa um arquivo de NF-e (XML ou PDF) e extrai automaticamente os dados.",
            description = "Efetua a leitura do XML ou extração textual via OCR/PDFBox do DANFE PDF para preenchimento ágil de notas e estoque."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Arquivo analisado e dados extraídos com sucesso."),
            @ApiResponse(responseCode = "400", description = "Arquivo vazio, corrompido ou em formato incompatível (deve ser XML ou PDF).",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PostMapping(value = "/parse", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ParsedInvoiceDTO> parseInvoice(
            @Parameter(description = "Arquivo da nota fiscal (XML da NF-e ou PDF do DANFE).", required = true)
            @RequestParam("file") MultipartFile file) {
        ParsedInvoiceDTO parsed = invoiceService.parseInvoiceFile(file);
        return ResponseEntity.ok(parsed);
    }

    /**
     * Salva uma nota fiscal de entrada no repositório de documentos da loja com metadados cadastrais.
     *
     * @param file          Arquivo original (PDF ou XML).
     * @param supplierName  Razão social ou nome do fornecedor.
     * @param supplierCnpj  CNPJ do fornecedor.
     * @param invoiceNumber Número da nota fiscal.
     * @param invoiceSeries Série da nota fiscal.
     * @param accessKey     Chave de acesso com 44 dígitos.
     * @param issueDate     Data de emissão.
     * @param totalAmount   Valor financeiro total da nota.
     * @param notes         Anotações internas.
     * @param itemsJson     JSON contendo a lista dos itens faturados.
     * @return Dados cadastrais da nota fiscal salva com status 201 Created.
     * @throws IOException Se houver falha de leitura dos bytes do arquivo.
     */
    @Operation(
            summary = "Salva uma nota fiscal de entrada no arquivo interno do sistema.",
            description = "Armazena o binário do documento de forma segura no banco de dados e associa metadados e itens adquiridos."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "201", description = "Nota fiscal salva e arquivada com sucesso."),
            @ApiResponse(responseCode = "400", description = "Dados da nota fiscal ou arquivo inválidos.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<SupplierInvoiceResponseDTO> createInvoice(
            @Parameter(description = "Arquivo digital da nota fiscal (PDF ou XML).", required = true)
            @RequestParam("file") MultipartFile file,

            @Parameter(description = "Razão social ou nome fantasia do fornecedor.", example = "AquaImports Distribuidora Ltda", required = true)
            @RequestParam("supplierName") String supplierName,

            @Parameter(description = "CNPJ do fornecedor emitente.", example = "12.345.678/0001-90")
            @RequestParam(value = "supplierCnpj", required = false) String supplierCnpj,

            @Parameter(description = "Número da nota fiscal (nNF).", example = "12345")
            @RequestParam(value = "invoiceNumber", required = false) String invoiceNumber,

            @Parameter(description = "Série da nota fiscal.", example = "1")
            @RequestParam(value = "invoiceSeries", required = false) String invoiceSeries,

            @Parameter(description = "Chave de acesso com 44 dígitos da NF-e.", example = "35230912345678000190550010000123451000123456")
            @RequestParam(value = "accessKey", required = false) String accessKey,

            @Parameter(description = "Data de emissão da nota fiscal (AAAA-MM-DD).", example = "2026-03-25")
            @RequestParam(value = "issueDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate issueDate,

            @Parameter(description = "Valor total da nota fiscal.", example = "1580.40")
            @RequestParam(value = "totalAmount", required = false) BigDecimal totalAmount,

            @Parameter(description = "Observações internas sobre o lote ou recebimento.", example = "Lote de rações com validade estendida.")
            @RequestParam(value = "notes", required = false) String notes,

            @Parameter(description = "JSON serializado com a lista de itens da nota.", example = "[{\"name\":\"Ração Tetra\",\"quantity\":10,\"unitPrice\":35.50}]")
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

    /**
     * Lista ou pesquisa notas fiscais arquivadas, com suporte a busca textual e período de emissão.
     *
     * @param query     Termo de pesquisa por nome do fornecedor, CNPJ ou número da nota.
     * @param startDate Data inicial de emissão (AAAA-MM-DD).
     * @param endDate   Data final de emissão (AAAA-MM-DD).
     * @return Lista das notas fiscais correspondentes aos filtros.
     */
    @Operation(
            summary = "Lista ou pesquisa notas fiscais de entrada armazenadas.",
            description = "Permite consultar o arquivo digital de compras por termo livre (fornecedor/CNPJ/nota) e intervalo de datas."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Notas fiscais listadas com sucesso.")
    })
    @GetMapping
    public ResponseEntity<List<SupplierInvoiceResponseDTO>> listInvoices(
            @Parameter(description = "Termo de busca (nome do fornecedor, CNPJ ou número da nota).", example = "AquaImports")
            @RequestParam(value = "query", required = false) String query,

            @Parameter(description = "Data inicial de emissão (AAAA-MM-DD).", example = "2026-01-01")
            @RequestParam(value = "startDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,

            @Parameter(description = "Data final de emissão (AAAA-MM-DD).", example = "2026-04-30")
            @RequestParam(value = "endDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        List<SupplierInvoiceResponseDTO> invoices = invoiceService.listInvoices(query, startDate, endDate);
        return ResponseEntity.ok(invoices);
    }

    /**
     * Obtém os detalhes cadastrais e resumo de itens de uma nota fiscal arquivada.
     *
     * @param id Identificador único da nota fiscal.
     * @return Detalhes da nota fiscal.
     */
    @Operation(
            summary = "Obtém os detalhes cadastrais de uma nota fiscal de entrada.",
            description = "Retorna os metadados do documento e a lista de itens adquiridos."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Nota fiscal encontrada com sucesso."),
            @ApiResponse(responseCode = "404", description = "Nota fiscal não encontrada no sistema.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @GetMapping("/{id}")
    public ResponseEntity<SupplierInvoiceResponseDTO> getInvoice(
            @Parameter(description = "Identificador único da nota fiscal.", example = "10", required = true)
            @PathVariable("id") Long id) {
        SupplierInvoiceResponseDTO response = invoiceService.getInvoiceById(id);
        return ResponseEntity.ok(response);
    }

    /**
     * Faz o download ou visualização inline do arquivo binário original (PDF ou XML) da nota fiscal.
     *
     * @param id            Identificador único da nota fiscal.
     * @param forceDownload Se true, força o download como anexo (Content-Disposition: attachment).
     * @return Stream binário do arquivo com headers seguros.
     */
    @Operation(
            summary = "Baixa ou visualiza o arquivo original (PDF ou XML) da nota fiscal.",
            description = "Transmite os bytes originais armazenados no banco de dados com headers de segurança (CSP e nosniff)."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Arquivo binário transmitido com sucesso."),
            @ApiResponse(responseCode = "404", description = "Nota fiscal não encontrada.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @GetMapping("/{id}/download")
    public ResponseEntity<byte[]> downloadInvoiceFile(
            @Parameter(description = "Identificador único da nota fiscal.", example = "10", required = true)
            @PathVariable("id") Long id,

            @Parameter(description = "Indica se deve forçar download como anexo (attachment) ou exibir inline.", example = "false")
            @RequestParam(value = "download", defaultValue = "false") boolean forceDownload
    ) {
        SupplierInvoice invoice = invoiceService.getInvoiceEntity(id);

        String dispositionType = forceDownload ? "attachment" : "inline";
        String safeFileName = invoice.getFileName() != null ? invoice.getFileName() : "nota_fiscal";
        String encodedFilename = URLEncoder.encode(safeFileName, StandardCharsets.UTF_8).replace("+", "%20");
        String safeContentType = "XML".equalsIgnoreCase(invoice.getFileType()) ? "application/xml" : "application/pdf";

        HttpHeaders headers = new HttpHeaders();
        headers.set(HttpHeaders.CONTENT_TYPE, safeContentType);
        headers.set(HttpHeaders.CONTENT_DISPOSITION, dispositionType + "; filename*=UTF-8''" + encodedFilename);
        headers.set("X-Content-Type-Options", "nosniff");
        headers.set("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; sandbox");
        if (invoice.getFileSize() != null) {
            headers.setContentLength(invoice.getFileSize());
        }

        return new ResponseEntity<>(invoice.getFileData(), headers, HttpStatus.OK);
    }

    /**
     * Exclui permanentemente uma nota fiscal arquivada do sistema.
     *
     * @param id Identificador único da nota fiscal.
     * @return Resposta vazia com status 204 No Content.
     */
    @Operation(
            summary = "Exclui uma nota fiscal do arquivo do sistema.",
            description = "Exclui o registro e os dados binários do arquivo do banco de dados."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "204", description = "Nota fiscal excluída com sucesso."),
            @ApiResponse(responseCode = "404", description = "Nota fiscal não encontrada.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteInvoice(
            @Parameter(description = "Identificador único da nota fiscal a excluir.", example = "10", required = true)
            @PathVariable("id") Long id) {
        invoiceService.deleteInvoice(id);
        return ResponseEntity.noContent().build();
    }
}
