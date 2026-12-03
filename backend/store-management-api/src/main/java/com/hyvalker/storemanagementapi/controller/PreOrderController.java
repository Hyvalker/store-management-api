package com.hyvalker.storemanagementapi.controller;

import com.hyvalker.storemanagementapi.dto.*;
import com.hyvalker.storemanagementapi.model.PreOrderItemImage;
import com.hyvalker.storemanagementapi.model.PreOrderStatus;
import com.hyvalker.storemanagementapi.service.PreOrderItemImageService;
import com.hyvalker.storemanagementapi.service.PreOrderService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Optional;
import java.util.concurrent.TimeUnit;

@Tag(name = "Pre-Orders", description = "Endpoints para gestão de Pedidos (Pré-Remessas), imagens, catálogo de pré-pedidos e conversão em remessa real.")
@RestController
@RequestMapping("/pre-orders")
@RequiredArgsConstructor
public class PreOrderController {

    private final PreOrderService preOrderService;
    private final PreOrderItemImageService preOrderItemImageService;

    @Operation(summary = "Lista todos os pedidos (pré-remessas) com filtros opcionais por status e fornecedor (somente ADMIN).")
    @GetMapping
    public List<PreOrderResponseDTO> findAll(
            @RequestParam(required = false) PreOrderStatus status,
            @RequestParam(required = false) Long supplierId
    ) {
        return preOrderService.findAll(status, supplierId);
    }

    @Operation(summary = "Lista itens sanitizados de pedidos em aberto para o Catálogo de Pré-pedidos (sem custos ou fornecedores).")
    @GetMapping("/catalog-items")
    public List<ClientPreOrderItemDTO> findOpenCatalogItems(
            @RequestParam(required = false) Long preOrderId
    ) {
        return preOrderService.findOpenCatalogItems(preOrderId);
    }

    @Operation(summary = "Busca um pedido (pré-remessa) pelo ID (somente ADMIN).")
    @GetMapping("/{id}")
    public ResponseEntity<PreOrderResponseDTO> findById(@PathVariable Long id) {
        return ResponseEntity.ok(preOrderService.findById(id));
    }

    @Operation(summary = "Cria um novo pedido (pré-remessa) com rateio proporcional de frete/extras (somente ADMIN).")
    @PostMapping
    public ResponseEntity<PreOrderResponseDTO> create(@Valid @RequestBody CreatePreOrderRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(preOrderService.create(request));
    }

    @Operation(summary = "Atualiza um pedido em aberto (somente ADMIN).")
    @PutMapping("/{id}")
    public ResponseEntity<PreOrderResponseDTO> update(
            @PathVariable Long id,
            @Valid @RequestBody CreatePreOrderRequest request
    ) {
        return ResponseEntity.ok(preOrderService.update(id, request));
    }

    @Operation(summary = "Converte um pedido em aberto em uma Remessa real, criando novos produtos se necessário e efetivando o estoque (somente ADMIN).")
    @PostMapping("/{id}/convert")
    public ResponseEntity<PreOrderResponseDTO> convertToShipment(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) ConvertPreOrderRequest request
    ) {
        return ResponseEntity.ok(preOrderService.convertToShipment(id, request));
    }

    @Operation(summary = "Cancela um pedido em aberto (somente ADMIN).")
    @PatchMapping("/{id}/cancel")
    public ResponseEntity<PreOrderResponseDTO> cancel(@PathVariable Long id) {
        return ResponseEntity.ok(preOrderService.cancel(id));
    }

    @Operation(summary = "Exclui permanentemente um pedido não convertido (somente ADMIN).")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        preOrderService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Faz upload de foto personalizada para um item do pedido (somente ADMIN).")
    @PostMapping(value = "/items/{itemId}/image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<PreOrderItemResponseDTO> uploadItemImage(
            @PathVariable Long itemId,
            @RequestParam("file") MultipartFile file
    ) {
        return ResponseEntity.ok(preOrderItemImageService.saveImage(itemId, file));
    }

    @Operation(summary = "Remove a foto personalizada de um item do pedido (somente ADMIN).")
    @DeleteMapping("/items/{itemId}/image")
    public ResponseEntity<PreOrderItemResponseDTO> deleteItemImage(@PathVariable Long itemId) {
        return ResponseEntity.ok(preOrderItemImageService.deleteImage(itemId));
    }

    @Operation(summary = "Serve a imagem pública de um item de pré-pedido para catálogo e Portal do Cliente.")
    @GetMapping("/items/{itemId}/image")
    public ResponseEntity<byte[]> getItemImage(@PathVariable Long itemId) {
        Optional<PreOrderItemImage> imageOpt = preOrderItemImageService.getImage(itemId);
        if (imageOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        PreOrderItemImage image = imageOpt.get();
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(image.getContentType()))
                .cacheControl(CacheControl.maxAge(30, TimeUnit.DAYS).cachePublic())
                .body(image.getImageData());
    }
}
