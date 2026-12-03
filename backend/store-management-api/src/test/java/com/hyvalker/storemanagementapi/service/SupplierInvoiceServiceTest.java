package com.hyvalker.storemanagementapi.service;

import com.hyvalker.storemanagementapi.dto.InvoiceItemDTO;
import com.hyvalker.storemanagementapi.dto.ParsedInvoiceDTO;
import com.hyvalker.storemanagementapi.dto.SupplierInvoiceResponseDTO;
import com.hyvalker.storemanagementapi.exception.InvoiceNotFoundException;
import com.hyvalker.storemanagementapi.model.SupplierInvoice;
import com.hyvalker.storemanagementapi.repository.SupplierInvoiceRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SupplierInvoiceServiceTest {

    @Mock
    private SupplierInvoiceRepository invoiceRepository;

    @Spy
    private InvoiceParserService invoiceParserService = new InvoiceParserService();

    @InjectMocks
    private SupplierInvoiceService invoiceService;

    @Test
    @DisplayName("Deve extrair dados de um XML de NF-e com sucesso")
    void shouldParseXmlSuccessfully() {
        String sampleXml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n" +
                "<nfeProc xmlns=\"http://www.portalfiscal.inf.br/nfe\">\n" +
                "  <NFe>\n" +
                "    <infNFe Id=\"NFe35230912345678000199550010000012341234567890\">\n" +
                "      <ide>\n" +
                "        <nNF>1234</nNF>\n" +
                "        <serie>1</serie>\n" +
                "        <dhEmi>2026-10-15T10:30:00-03:00</dhEmi>\n" +
                "      </ide>\n" +
                "      <emit>\n" +
                "        <CNPJ>12345678000199</CNPJ>\n" +
                "        <xNome>OCEAN CORAIS E PEIXES LTDA</xNome>\n" +
                "        <xFant>OCEAN AQUARIOS</xFant>\n" +
                "      </emit>\n" +
                "      <total>\n" +
                "        <ICMSTot>\n" +
                "          <vNF>1850.50</vNF>\n" +
                "        </ICMSTot>\n" +
                "      </total>\n" +
                "      <det nItem=\"1\">\n" +
                "        <prod>\n" +
                "          <cProd>CX-01</cProd>\n" +
                "          <xProd>Coral Torch Roxo Gold</xProd>\n" +
                "          <NCM>05080000</NCM>\n" +
                "          <qCom>2.0000</qCom>\n" +
                "          <vUnCom>450.00</vUnCom>\n" +
                "          <vProd>900.00</vProd>\n" +
                "        </prod>\n" +
                "      </det>\n" +
                "    </infNFe>\n" +
                "  </NFe>\n" +
                "</nfeProc>";

        MockMultipartFile file = new MockMultipartFile(
                "file", "nfe_teste.xml", "application/xml", sampleXml.getBytes(StandardCharsets.UTF_8)
        );

        ParsedInvoiceDTO result = invoiceService.parseInvoiceFile(file);

        assertThat(result).isNotNull();
        assertThat(result.getFileType()).isEqualTo("XML");
        assertThat(result.getSupplierName()).isEqualTo("OCEAN AQUARIOS");
        assertThat(result.getSupplierCnpj()).isEqualTo("12.345.678/0001-99");
        assertThat(result.getInvoiceNumber()).isEqualTo("1234");
        assertThat(result.getInvoiceSeries()).isEqualTo("1");
        assertThat(result.getIssueDate()).isEqualTo(LocalDate.of(2026, 10, 15));
        assertThat(result.getTotalAmount()).isEqualByComparingTo(new BigDecimal("1850.50"));
        assertThat(result.getAccessKey()).isEqualTo("35230912345678000199550010000012341234567890");
        assertThat(result.getItems()).hasSize(1);
        assertThat(result.getItems().get(0).getName()).isEqualTo("Coral Torch Roxo Gold");
    }

    @Test
    @DisplayName("Deve salvar uma nota fiscal no repositório com sucesso")
    void shouldSaveInvoiceSuccessfully() throws IOException {
        MockMultipartFile file = new MockMultipartFile(
                "file", "danfe.pdf", "application/pdf", "%PDF-1.4 DUMMY_PDF_CONTENT".getBytes(StandardCharsets.UTF_8)
        );

        SupplierInvoice savedEntity = SupplierInvoice.builder()
                .id(1L)
                .supplierName("Reef Imports Distribuidora")
                .supplierCnpj("99.888.777/0001-66")
                .invoiceNumber("54321")
                .invoiceSeries("1")
                .accessKey("35230912345678000199550010000012341234567890")
                .issueDate(LocalDate.of(2026, 10, 10))
                .totalAmount(new BigDecimal("3500.00"))
                .fileName("danfe.pdf")
                .fileType("PDF")
                .contentType("application/pdf")
                .fileSize(file.getSize())
                .fileData(file.getBytes())
                .build();

        when(invoiceRepository.save(any(SupplierInvoice.class))).thenReturn(savedEntity);

        SupplierInvoiceResponseDTO response = invoiceService.saveInvoice(
                file,
                "Reef Imports Distribuidora",
                "99.888.777/0001-66",
                "54321",
                "1",
                "35230912345678000199550010000012341234567890",
                LocalDate.of(2026, 10, 10),
                new BigDecimal("3500.00"),
                "Peixes quarentenados",
                "[]"
        );

        assertThat(response).isNotNull();
        assertThat(response.getId()).isEqualTo(1L);
        assertThat(response.getSupplierName()).isEqualTo("Reef Imports Distribuidora");
        assertThat(response.getInvoiceNumber()).isEqualTo("54321");
        assertThat(response.getFileType()).isEqualTo("PDF");
        verify(invoiceRepository, times(1)).save(any(SupplierInvoice.class));
    }

    @Test
    @DisplayName("Deve falhar ao salvar sem arquivo ou sem fornecedor")
    void shouldFailWhenMissingRequiredFields() {
        MockMultipartFile emptyFile = new MockMultipartFile("file", "vazio.pdf", "application/pdf", new byte[0]);

        assertThatThrownBy(() -> invoiceService.saveInvoice(
                emptyFile, "Fornecedor", null, null, null, null, null, null, null, null
        )).isInstanceOf(IllegalArgumentException.class)
          .hasMessageContaining("obrigatório");

        MockMultipartFile validFile = new MockMultipartFile("file", "doc.pdf", "application/pdf", "%PDF-1.4".getBytes(StandardCharsets.UTF_8));

        assertThatThrownBy(() -> invoiceService.saveInvoice(
                validFile, "   ", null, null, null, null, null, null, null, null
        )).isInstanceOf(IllegalArgumentException.class)
          .hasMessageContaining("fornecedor é obrigatório");
    }

    @Test
    @DisplayName("Deve rejeitar arquivos com extensão ou assinatura inválida (ex: HTML disfarçado)")
    void shouldRejectInvalidFileTypesOrMagicBytes() {
        MockMultipartFile htmlFile = new MockMultipartFile(
                "file", "exploit.html", "text/html", "<script>alert(1)</script>".getBytes(StandardCharsets.UTF_8)
        );
        assertThatThrownBy(() -> invoiceService.saveInvoice(
                htmlFile, "Fornecedor", null, null, null, null, null, null, null, null
        )).isInstanceOf(IllegalArgumentException.class)
          .hasMessageContaining("Formato de arquivo não permitido");

        MockMultipartFile fakePdf = new MockMultipartFile(
                "file", "falso.pdf", "application/pdf", "NOT_A_PDF_HEADER".getBytes(StandardCharsets.UTF_8)
        );
        assertThatThrownBy(() -> invoiceService.saveInvoice(
                fakePdf, "Fornecedor", null, null, null, null, null, null, null, null
        )).isInstanceOf(IllegalArgumentException.class)
          .hasMessageContaining("assinatura válida de documento PDF");
    }

    @Test
    @DisplayName("Deve listar notas com ou sem filtros")
    void shouldListInvoices() {
        SupplierInvoice inv = SupplierInvoice.builder()
                .id(1L)
                .supplierName("Aquario Marinho SP")
                .invoiceNumber("100")
                .fileName("nota.xml")
                .fileType("XML")
                .contentType("application/xml")
                .build();

        when(invoiceRepository.findAllByOrderByIssueDateDescCreatedAtDesc()).thenReturn(List.of(inv));

        List<SupplierInvoiceResponseDTO> list = invoiceService.listInvoices(null, null, null);
        assertThat(list).hasSize(1);
        assertThat(list.get(0).getSupplierName()).isEqualTo("Aquario Marinho SP");

        when(invoiceRepository.searchInvoices(eq("Marinho"), any(), any())).thenReturn(List.of(inv));
        List<SupplierInvoiceResponseDTO> filtered = invoiceService.listInvoices("Marinho", null, null);
        assertThat(filtered).hasSize(1);
    }

    @Test
    @DisplayName("Deve lançar InvoiceNotFoundException ao buscar nota inexistente")
    void shouldThrowWhenInvoiceNotFound() {
        when(invoiceRepository.findById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> invoiceService.getInvoiceById(999L))
                .isInstanceOf(InvoiceNotFoundException.class)
                .hasMessageContaining("999");
    }

    @Test
    @DisplayName("Deve deletar nota fiscal existente com sucesso")
    void shouldDeleteInvoice() {
        when(invoiceRepository.existsById(1L)).thenReturn(true);

        invoiceService.deleteInvoice(1L);

        verify(invoiceRepository, times(1)).deleteById(1L);
    }
}
