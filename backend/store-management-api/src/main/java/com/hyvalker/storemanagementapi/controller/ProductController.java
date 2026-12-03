package com.hyvalker.storemanagementapi.controller;

import com.hyvalker.storemanagementapi.dto.CreateProductRequest;
import com.hyvalker.storemanagementapi.dto.UpdateProductRequest;
import com.hyvalker.storemanagementapi.dto.CreateStockEntryRequest;
import com.hyvalker.storemanagementapi.dto.ProductResponseDTO;
import com.hyvalker.storemanagementapi.dto.CreateStockLossRequest;
import com.hyvalker.storemanagementapi.dto.StockLossResponseDTO;
import com.hyvalker.storemanagementapi.exception.ApiError;
import com.hyvalker.storemanagementapi.exception.ProductNotFoundException;
import com.hyvalker.storemanagementapi.model.SubCategory;
import com.hyvalker.storemanagementapi.service.ProductImageService;
import com.hyvalker.storemanagementapi.service.ProductService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.concurrent.TimeUnit;

/**
 * Controller responsável pelo catálogo de produtos e seres vivos, controle de inventário físico,
 * reposição de compras, perdas/descartes e curadoria de fotos oficiais.
 */
@Tag(name = "Products", description = "Endpoints para catálogo de produtos, controle de estoque, reposição, perdas e imagens.")
@RestController
@RequestMapping("/products")
public class ProductController {

    private final ProductService productService;
    private final ProductImageService productImageService;

    public ProductController(ProductService productService, ProductImageService productImageService) {
        this.productService = productService;
        this.productImageService = productImageService;
    }

    /**
     * Cadastra um novo produto ou animal no catálogo da loja.
     *
     * @param request Dados cadastrais do novo produto.
     * @return Produto criado com status 201 Created.
     */
    @Operation(
            summary = "Cadastra um novo produto.",
            description = "Insere um novo item ou animal no catálogo, inferindo automaticamente subcategoria taxonômica e imagem padrão caso não fornecidas."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "201", description = "Produto cadastrado com sucesso."),
            @ApiResponse(responseCode = "400", description = "Dados inválidos na requisição (ex: valores negativos ou campos obrigatórios ausentes).",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "409", description = "Código de barras já existente para outro produto.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PostMapping
    public ResponseEntity<ProductResponseDTO> createProduct(@Valid @RequestBody CreateProductRequest request) {
        ProductResponseDTO response = productService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /**
     * Registra uma saída de estoque decorrente de perda (óbito de ser vivo, quebra ou descarte).
     *
     * @param request Dados da perda de estoque (ID do produto, quantidade, motivo e custo).
     * @return Dados atualizados do produto com o estoque decrementado.
     */
    @Operation(
            summary = "Registra uma perda ou baixa de estoque.",
            description = "Subtrai do estoque físico a quantidade perdida, auditando o motivo da baixa e o prejuízo financeiro correspondente."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Perda registrada e estoque debitado com sucesso."),
            @ApiResponse(responseCode = "400", description = "Dados da perda inválidos.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Produto informado não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "409", description = "Estoque físico insuficiente para dar a baixa informada.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PostMapping("/stock-loss")
    public ResponseEntity<ProductResponseDTO> createStockLoss(
            @Valid @RequestBody CreateStockLossRequest request
    ) {
        return ResponseEntity.ok(
                productService.createStockLoss(request)
        );
    }

    /**
     * Lista o histórico completo de baixas de estoque registradas no sistema.
     *
     * @return Lista cronológica decrescente dos registros de perda com cálculo de prejuízo.
     */
    @Operation(
            summary = "Lista todas as baixas / perdas de estoque registradas.",
            description = "Recupera os registros de perdas com detalhes do produto, quantidade, motivo e impacto no custo e na venda."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Lista de perdas recuperada com sucesso.")
    })
    @GetMapping("/stock-loss")
    public List<StockLossResponseDTO> getStockLosses() {
        return productService.getStockLosses();
    }

    /**
     * Lista todos os produtos cadastrados com filtro opcional por subcategoria taxonômica.
     *
     * @param subCategory Subcategoria taxonômica opcional para filtragem.
     * @return Lista de produtos cadastrados.
     */
    @Operation(
            summary = "Lista todos os produtos cadastrados.",
            description = "Retorna a relação de produtos, permitindo filtrar por subcategoria (ex: CORAL, MARINE_FISH, EQUIPMENT)."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Produtos listados com sucesso.")
    })
    @GetMapping
    public List<ProductResponseDTO> findAll(
            @Parameter(description = "Subcategoria taxonômica para filtragem (opcional).", example = "MARINE_FISH")
            @RequestParam(required = false) SubCategory subCategory) {
        if (subCategory != null) {
            return productService.findBySubCategory(subCategory);
        }
        return productService.findAll();
    }

    /**
     * Busca um produto ativo através de seu código de barras.
     *
     * @param barcode Código de barras cadastrado no produto.
     * @return Dados do produto correspondente.
     */
    @Operation(
            summary = "Busca produto ativo pelo código de barras.",
            description = "Localiza rapidamente o produto utilizando o leitor de código de barras ou digitação manual do EAN/código interno."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Produto encontrado com sucesso."),
            @ApiResponse(responseCode = "404", description = "Produto com o código informado não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @GetMapping("/barcode/{barcode}")
    public ResponseEntity<ProductResponseDTO> findByBarcode(
            @Parameter(description = "Código de barras do produto.", example = "7891234567890", required = true)
            @PathVariable String barcode
    ) {
        ProductResponseDTO response = productService.findByBarcode(barcode)
                .orElseThrow(() -> new ProductNotFoundException(
                        "Produto não encontrado."
                ));
        return ResponseEntity.ok(response);
    }

    /**
     * Busca produtos ativos através de busca textual por nome (popular ou científico).
     *
     * @param name Termo de busca para o nome do produto.
     * @return Lista de produtos correspondentes.
     */
    @Operation(
            summary = "Busca produtos ativos pelo nome.",
            description = "Realiza busca case-insensitive e acento-insensível no nome comercial e científico dos produtos."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Produtos encontrados com sucesso.")
    })
    @GetMapping("/search")
    public List<ProductResponseDTO> searchByName(
            @Parameter(description = "Termo ou palavra-chave contida no nome do produto.", example = "palhaço", required = true)
            @RequestParam String name
    ) {
        return productService.searchByName(name);
    }

    /**
     * Busca os detalhes de um produto pelo seu identificador único.
     *
     * @param id Identificador único do produto.
     * @return Detalhes completos do produto.
     */
    @Operation(
            summary = "Busca produto por ID.",
            description = "Retorna os detalhes completos do produto informado."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Produto encontrado com sucesso."),
            @ApiResponse(responseCode = "404", description = "Produto não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @GetMapping("/{id}")
    public ResponseEntity<ProductResponseDTO> findById(
            @Parameter(description = "Identificador único do produto.", example = "1", required = true)
            @PathVariable Long id) {
        ProductResponseDTO response = productService.findById(id)
                .orElseThrow(() -> new ProductNotFoundException("Produto não encontrado"));

        return ResponseEntity.ok(response);
    }

    /**
     * Atualiza as informações cadastrais de um produto.
     * Preços de custo e venda devem ser alterados via entrada de estoque.
     *
     * @param id      Identificador único do produto.
     * @param request Dados cadastrais a serem atualizados.
     * @return Produto atualizado.
     */
    @Operation(
            summary = "Atualiza informações de um produto já cadastrado.",
            description = "Atualiza nome, tipo, subcategoria, código de barras e imagem padrão do produto."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Produto atualizado com sucesso."),
            @ApiResponse(responseCode = "400", description = "Dados inválidos na requisição.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Produto não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PutMapping("/{id}")
    public ResponseEntity<ProductResponseDTO> updateProduct(
            @Parameter(description = "Identificador único do produto a ser atualizado.", example = "1", required = true)
            @PathVariable Long id,
            @Valid @RequestBody UpdateProductRequest request) {
        ProductResponseDTO response = productService.update(id, request)
                .orElseThrow(() -> new ProductNotFoundException("Produto não encontrado."));

        return ResponseEntity.ok(response);
    }

    /**
     * Desativa logicamente um produto do catálogo.
     *
     * @param id Identificador único do produto a ser desativado.
     * @return Resposta vazia com status 204 No Content.
     */
    @Operation(
            summary = "Desativa o produto da lista de produtos cadastrados.",
            description = "Realiza exclusão lógica do produto, preservando o histórico de pedidos e movimentações anteriores."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "204", description = "Produto desativado com sucesso."),
            @ApiResponse(responseCode = "404", description = "Produto não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deactivateProduct(
            @Parameter(description = "Identificador único do produto a ser desativado.", example = "1", required = true)
            @PathVariable Long id) {
        productService.deactivateProduct(id);
        return ResponseEntity.noContent().build();
    }

    /**
     * Reativa um produto previamente desativado.
     *
     * @param id Identificador único do produto a ser reativado.
     * @return Dados do produto reativado.
     */
    @Operation(
            summary = "Reativa um produto desativado.",
            description = "Restaura o status ativo do produto, permitindo que ele seja novamente vendido e listado nas buscas normais."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Produto reativado com sucesso."),
            @ApiResponse(responseCode = "400", description = "Produto já se encontra ativo.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Produto não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PatchMapping("/{id}/reactivate")
    public ResponseEntity<ProductResponseDTO> reactivateProduct(
            @Parameter(description = "Identificador único do produto a ser reativado.", example = "1", required = true)
            @PathVariable Long id) {
        return ResponseEntity.ok(productService.reactivateProduct(id));
    }

    /**
     * Registra uma entrada ou reposição de estoque com novos valores de custo e venda.
     *
     * @param request        Dados da entrada de estoque (ID do produto, quantidade, custo, preço de venda/markup).
     * @param authentication Dados de autenticação do operador (para validação de privilégios de ajuste de preço).
     * @return Dados do produto com estoque e preços atualizados.
     */
    @Operation(
            summary = "Registra uma entrada/reposição de mercadoria no estoque.",
            description = "Incrementa o estoque físico e atualiza o preço de custo e venda/markup do produto de forma auditada."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Entrada de estoque processada com sucesso."),
            @ApiResponse(responseCode = "400", description = "Dados da entrada de estoque inválidos.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Operador sem permissão para reajustes exclusivos de administração.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Produto informado não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PostMapping("/stock-entry")
    public ResponseEntity<ProductResponseDTO> createStockEntry(
            @Valid @RequestBody CreateStockEntryRequest request,
            Authentication authentication
    ) {
        boolean isAdmin = authentication != null && authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        return ResponseEntity.ok(productService.createStockEntry(request, isAdmin));
    }

    /**
     * Retorna a imagem oficial cadastrada para o produto (armazenada em banco de dados).
     *
     * @param id Identificador único do produto.
     * @return Bytes da imagem em formato raw com cabeçalhos de cache e tipo MIME apropriados.
     */
    @Operation(
            summary = "Retorna a imagem oficial cadastrada para o produto.",
            description = "Transmite os bytes binários da imagem fotográfica real do item com cabeçalho de cache público de 7 dias."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Imagem retornada com sucesso."),
            @ApiResponse(responseCode = "404", description = "Imagem personalizada não cadastrada para o produto.")
    })
    @GetMapping("/{id}/image")
    public ResponseEntity<byte[]> getProductImage(
            @Parameter(description = "Identificador único do produto.", example = "1", required = true)
            @PathVariable Long id) {
        return productImageService.getImage(id)
                .map(img -> ResponseEntity.ok()
                        .contentType(MediaType.parseMediaType(img.getContentType()))
                        .header("X-Content-Type-Options", "nosniff")
                        .cacheControl(CacheControl.maxAge(java.time.Duration.ofDays(7)).cachePublic())
                        .body(img.getImageData()))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    /**
     * Faz o upload da foto oficial personalizada para a curadoria visual do produto.
     *
     * @param id   Identificador único do produto.
     * @param file Arquivo binário de imagem (JPEG, PNG, WebP).
     * @return Dados do produto com o link da nova imagem atualizado.
     */
    @Operation(
            summary = "Upload de foto oficial para curadoria visual do produto.",
            description = "Substitui ou cadastra a foto real do exemplar/mercadoria na vitrine da loja."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Foto enviada e vinculada com sucesso."),
            @ApiResponse(responseCode = "400", description = "Arquivo inválido ou formato incompatível.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Produto não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PostMapping(value = "/{id}/image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ProductResponseDTO> uploadProductImage(
            @Parameter(description = "Identificador único do produto.", example = "1", required = true)
            @PathVariable Long id,
            @Parameter(description = "Arquivo da imagem fotográfica a ser enviada.", required = true)
            @RequestParam("file") MultipartFile file
    ) {
        ProductResponseDTO response = productImageService.saveImage(id, file);
        return ResponseEntity.ok(response);
    }

    /**
     * Remove a foto personalizada oficial do produto, restaurando a imagem taxonômica padrão.
     *
     * @param id Identificador único do produto.
     * @return Dados do produto atualizados.
     */
    @Operation(
            summary = "Remove a foto oficial personalizada do produto.",
            description = "Exclui a foto real customizada, revertendo o item para o slug de espécie taxonômica padrão."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Foto personalizada removida com sucesso."),
            @ApiResponse(responseCode = "404", description = "Produto não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @DeleteMapping("/{id}/image")
    public ResponseEntity<ProductResponseDTO> deleteProductImage(
            @Parameter(description = "Identificador único do produto.", example = "1", required = true)
            @PathVariable Long id) {
        ProductResponseDTO response = productImageService.deleteImage(id);
        return ResponseEntity.ok(response);
    }

    /**
     * Gera um código de barras interno exclusivo EAN-13 para animais ou produtos sem código de barras de fábrica.
     *
     * @return DTO com o código de barras gerado.
     */
    @Operation(
            summary = "Gera um código de barras interno exclusivo EAN-13.",
            description = "Gera um código no padrão GS1 de circulação restrita (prefixo 20) com dígito verificador matemático e garantia de unicidade."
    )
    @GetMapping("/generate-barcode")
    public ResponseEntity<java.util.Map<String, String>> generateBarcode() {
        String barcode = productService.generateInternalBarcode();
        return ResponseEntity.ok(java.util.Map.of("barcode", barcode));
    }
}
