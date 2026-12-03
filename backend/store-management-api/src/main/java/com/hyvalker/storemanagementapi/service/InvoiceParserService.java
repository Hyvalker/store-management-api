package com.hyvalker.storemanagementapi.service;

import com.hyvalker.storemanagementapi.dto.InvoiceItemDTO;
import com.hyvalker.storemanagementapi.dto.ParsedInvoiceDTO;
import lombok.extern.slf4j.Slf4j;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.NodeList;

import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilder;
import javax.xml.parsers.DocumentBuilderFactory;
import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Serviço de processamento e extração de dados fiscais a partir de notas de fornecedor.
 * <p>
 * Suporta o XML oficial da NF-e (layout SEFAZ Brasil) e extração textual via Apache PDFBox
 * de representações impressas de DANFE em PDF.
 */
@Slf4j
@Service
public class InvoiceParserService {

    private static final DateTimeFormatter BR_DATE_FORMAT = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    /**
     * Analisa o arquivo de nota fiscal recebido e despacha para o parser especializado (XML ou PDF).
     *
     * @param file Arquivo binário enviado via upload.
     * @return DTO com as informações extraídas da nota fiscal.
     * @throws IllegalArgumentException Se o arquivo for nulo, vazio ou de formato desconhecido.
     */
    public ParsedInvoiceDTO parse(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("O arquivo enviado está vazio.");
        }

        String fileName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "documento";
        String lowerName = fileName.toLowerCase();

        try {
            byte[] bytes = file.getBytes();

            if (lowerName.endsWith(".xml") || (file.getContentType() != null && file.getContentType().contains("xml"))) {
                return parseXml(bytes, fileName);
            } else if (lowerName.endsWith(".pdf") || (file.getContentType() != null && file.getContentType().contains("pdf"))) {
                return parsePdf(bytes, fileName);
            } else {
                throw new IllegalArgumentException("Formato de arquivo não suportado. Envie um arquivo XML ou PDF.");
            }
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            log.error("Erro ao analisar arquivo de nota fiscal: {}", fileName, e);
            throw new IllegalArgumentException("Falha ao analisar o arquivo: verifique se é um XML ou PDF válido.", e);
        }
    }

    /**
     * Extrai os dados diretamente do XML oficial da NF-e (layout nacional padrão SEFAZ).
     *
     * @param bytes    Bytes do conteúdo XML.
     * @param fileName Nome do arquivo.
     * @return DTO com fornecedor, chave, totais e itens da compra.
     * @throws Exception Se ocorrer erro de parsing no documento DOM.
     */
    public ParsedInvoiceDTO parseXml(byte[] bytes, String fileName) throws Exception {
        // Sanitização defensiva: substitui '&' avulsos que não sejam entidades XML válidas
        String xmlContent = new String(bytes, StandardCharsets.UTF_8);
        String sanitizedXml = xmlContent.replaceAll("&(?!(amp|lt|gt|quot|apos|#\\d+|#x[0-9a-fA-F]+);)", "&amp;");
        byte[] sanitizedBytes = sanitizedXml.getBytes(StandardCharsets.UTF_8);

        DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
        factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
        factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
        factory.setFeature("http://xml.org/sax/features/external-general-entities", false);
        factory.setFeature("http://xml.org/sax/features/external-parameter-entities", false);
        factory.setFeature("http://apache.org/xml/features/nonvalidating/load-external-dtd", false);
        factory.setXIncludeAware(false);
        factory.setExpandEntityReferences(false);
        factory.setNamespaceAware(true);
        DocumentBuilder builder = factory.newDocumentBuilder();
        Document doc = builder.parse(new ByteArrayInputStream(sanitizedBytes));
        doc.getDocumentElement().normalize();

        ParsedInvoiceDTO dto = new ParsedInvoiceDTO();
        dto.setFileName(fileName);
        dto.setFileType("XML");

        // 1. Chave de Acesso (atributo Id na tag infNFe)
        NodeList infNFeNodes = doc.getElementsByTagName("infNFe");
        if (infNFeNodes.getLength() > 0) {
            Element infNFe = (Element) infNFeNodes.item(0);
            String idAttr = infNFe.getAttribute("Id");
            if (idAttr != null && !idAttr.isBlank()) {
                dto.setAccessKey(idAttr.replace("NFe", "").trim());
            }
        }

        // 2. Dados de identificação da NF-e (ide)
        NodeList ideNodes = doc.getElementsByTagName("ide");
        if (ideNodes.getLength() > 0) {
            Element ide = (Element) ideNodes.item(0);
            dto.setInvoiceNumber(getTagValue(ide, "nNF"));
            dto.setInvoiceSeries(getTagValue(ide, "serie"));

            String dhEmi = getTagValue(ide, "dhEmi");
            if (dhEmi == null || dhEmi.isBlank()) {
                dhEmi = getTagValue(ide, "dEmi");
            }
            if (dhEmi != null && dhEmi.length() >= 10) {
                try {
                    dto.setIssueDate(LocalDate.parse(dhEmi.substring(0, 10)));
                } catch (Exception ignored) {}
            }
        }

        // 3. Dados do Fornecedor / Emitente (emit)
        NodeList emitNodes = doc.getElementsByTagName("emit");
        if (emitNodes.getLength() > 0) {
            Element emit = (Element) emitNodes.item(0);
            String xNome = getTagValue(emit, "xNome");
            String xFant = getTagValue(emit, "xFant");
            dto.setSupplierName(xFant != null && !xFant.isBlank() ? xFant : xNome);
            dto.setSupplierCnpj(formatCnpj(getTagValue(emit, "CNPJ")));
        }

        // 4. Valor Total da NF-e (total > ICMSTot > vNF)
        NodeList totalNodes = doc.getElementsByTagName("ICMSTot");
        if (totalNodes.getLength() > 0) {
            Element total = (Element) totalNodes.item(0);
            String vNF = getTagValue(total, "vNF");
            if (vNF != null && !vNF.isBlank()) {
                try {
                    dto.setTotalAmount(new BigDecimal(vNF.trim()));
                } catch (Exception ignored) {}
            }
        }

        // 5. Itens da NF-e (det)
        NodeList detNodes = doc.getElementsByTagName("det");
        List<InvoiceItemDTO> items = new ArrayList<>();
        for (int i = 0; i < detNodes.getLength(); i++) {
            Element det = (Element) detNodes.item(i);
            NodeList prodNodes = det.getElementsByTagName("prod");
            if (prodNodes.getLength() > 0) {
                Element prod = (Element) prodNodes.item(0);
                InvoiceItemDTO item = new InvoiceItemDTO();
                item.setName(getTagValue(prod, "xProd"));
                item.setCode(getTagValue(prod, "cProd"));
                item.setNcm(getTagValue(prod, "NCM"));

                String qCom = getTagValue(prod, "qCom");
                if (qCom != null) {
                    try { item.setQuantity(new BigDecimal(qCom.trim())); } catch (Exception ignored) {}
                }

                String vUnCom = getTagValue(prod, "vUnCom");
                if (vUnCom != null) {
                    try { item.setUnitPrice(new BigDecimal(vUnCom.trim())); } catch (Exception ignored) {}
                }

                String vProd = getTagValue(prod, "vProd");
                if (vProd != null) {
                    try { item.setTotalPrice(new BigDecimal(vProd.trim())); } catch (Exception ignored) {}
                }

                items.add(item);
            }
        }
        dto.setItems(items);

        return dto;
    }

    /**
     * Extrai os dados do texto do PDF do DANFE usando Apache PDFBox e padrões regex.
     *
     * @param bytes    Bytes do documento PDF.
     * @param fileName Nome do arquivo original.
     * @return DTO com chave, CNPJ, número e emitente extraídos.
     * @throws Exception Se houver falha de decodificação no PDFBox.
     */
    public ParsedInvoiceDTO parsePdf(byte[] bytes, String fileName) throws Exception {
        ParsedInvoiceDTO dto = new ParsedInvoiceDTO();
        dto.setFileName(fileName);
        dto.setFileType("PDF");

        String text;
        try (PDDocument document = Loader.loadPDF(bytes)) {
            PDFTextStripper stripper = new PDFTextStripper();
            text = stripper.getText(document);
        }

        if (text == null || text.isBlank()) {
            return dto;
        }

        // 1. Chave de acesso (44 dígitos agrupados de 4 em 4)
        Pattern keyPattern = Pattern.compile("(?i)(?:CHAVE DE ACESSO|CHAVE)?[^\\d]{0,20}?(\\d{4}\\s*\\d{4}\\s*\\d{4}\\s*\\d{4}\\s*\\d{4}\\s*\\d{4}\\s*\\d{4}\\s*\\d{4}\\s*\\d{4}\\s*\\d{4}\\s*\\d{4})");
        Matcher keyMatcher = keyPattern.matcher(text);
        if (keyMatcher.find()) {
            String cleanKey = keyMatcher.group(1).replaceAll("\\s+", "");
            if (cleanKey.length() == 44) {
                dto.setAccessKey(cleanKey);
            }
        }

        // 2. CNPJ do emitente
        Pattern cnpjPattern = Pattern.compile("\\b(\\d{2}\\.\\d{3}\\.\\d{3}/\\d{4}-\\d{2})\\b");
        Matcher cnpjMatcher = cnpjPattern.matcher(text);
        if (cnpjMatcher.find()) {
            dto.setSupplierCnpj(cnpjMatcher.group(1));
        }

        // 3. Número da NF-e
        Pattern numPattern = Pattern.compile("(?i)(?:N[º°\\.]?\\s*[:\\.]?\\s*|NF-e\\s*N[º°\\.]?\\s*)(\\d{1,3}(?:\\.\\d{3})*|\\d{1,9})\\s+(?:S[eé]rie\\s*[:\\.]?\\s*(\\d+))?");
        Matcher numMatcher = numPattern.matcher(text);
        if (numMatcher.find()) {
            dto.setInvoiceNumber(numMatcher.group(1).replace(".", ""));
            if (numMatcher.group(2) != null) {
                dto.setInvoiceSeries(numMatcher.group(2));
            }
        }

        // 4. Data de Emissão (DD/MM/AAAA)
        Pattern datePattern = Pattern.compile("(?i)(?:DATA D[EA] EMISS[AÃ]O|EMISS[AÃ]O)[^\\d]{0,20}?(\\d{2}/\\d{2}/\\d{4})");
        Matcher dateMatcher = datePattern.matcher(text);
        if (dateMatcher.find()) {
            try {
                dto.setIssueDate(LocalDate.parse(dateMatcher.group(1), BR_DATE_FORMAT));
            } catch (Exception ignored) {}
        } else {
            // Procura a primeira data no documento
            Pattern genericDate = Pattern.compile("\\b(\\d{2}/\\d{2}/\\d{4})\\b");
            Matcher genericDateMatcher = genericDate.matcher(text);
            if (genericDateMatcher.find()) {
                try {
                    dto.setIssueDate(LocalDate.parse(genericDateMatcher.group(1), BR_DATE_FORMAT));
                } catch (Exception ignored) {}
            }
        }

        // 5. Valor Total da Nota
        Pattern valPattern = Pattern.compile("(?i)(?:VALOR TOTAL DA NOTA|VALOR TOTAL DO NOTA|V\\. TOTAL DA NOTA|TOTAL DA NOTA|VALOR LIQUIDO)[^\\d]{0,35}?(?:R\\$\\s*)?([\\d\\.]+,\\d{2})");
        Matcher valMatcher = valPattern.matcher(text);
        if (valMatcher.find()) {
            String valStr = valMatcher.group(1).replace(".", "").replace(",", ".");
            try {
                dto.setTotalAmount(new BigDecimal(valStr));
            } catch (Exception ignored) {}
        }

        // 6. Nome do Fornecedor / Razão Social
        // No DANFE, o nome do emitente geralmente é a primeira ou segunda linha de texto relevante no topo
        String[] lines = text.split("\\r?\\n");
        for (String line : lines) {
            String trimmed = line.trim();
            if (trimmed.length() > 3
                    && !trimmed.toUpperCase().contains("DANFE")
                    && !trimmed.toUpperCase().contains("DOCUMENTO AUXILIAR")
                    && !trimmed.toUpperCase().contains("ENTRADA")
                    && !trimmed.toUpperCase().contains("SAÍDA")
                    && !trimmed.toUpperCase().contains("CHAVE")
                    && !trimmed.matches(".*\\d{2}\\.\\d{3}\\.\\d{3}.*")) {
                dto.setSupplierName(trimmed);
                break;
            }
        }

        return dto;
    }

    private String getTagValue(Element parent, String tagName) {
        NodeList nodes = parent.getElementsByTagName(tagName);
        if (nodes.getLength() > 0 && nodes.item(0).getFirstChild() != null) {
            return nodes.item(0).getFirstChild().getNodeValue();
        }
        return null;
    }

    private String formatCnpj(String cnpj) {
        if (cnpj == null) return null;
        String clean = cnpj.replaceAll("\\D", "");
        if (clean.length() == 14) {
            return clean.substring(0, 2) + "." +
                    clean.substring(2, 5) + "." +
                    clean.substring(5, 8) + "/" +
                    clean.substring(8, 12) + "-" +
                    clean.substring(12, 14);
        }
        return cnpj;
    }
}
