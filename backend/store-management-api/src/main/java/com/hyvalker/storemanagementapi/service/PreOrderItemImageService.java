package com.hyvalker.storemanagementapi.service;

import com.hyvalker.storemanagementapi.dto.PreOrderItemResponseDTO;
import com.hyvalker.storemanagementapi.exception.InvalidPreOrderException;
import com.hyvalker.storemanagementapi.exception.PreOrderNotFoundException;
import com.hyvalker.storemanagementapi.model.PreOrderItem;
import com.hyvalker.storemanagementapi.model.PreOrderItemImage;
import com.hyvalker.storemanagementapi.model.Product;
import com.hyvalker.storemanagementapi.model.ProductImage;
import com.hyvalker.storemanagementapi.repository.PreOrderItemImageRepository;
import com.hyvalker.storemanagementapi.repository.PreOrderItemRepository;
import com.hyvalker.storemanagementapi.repository.ProductImageRepository;
import com.hyvalker.storemanagementapi.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageInputStream;
import javax.imageio.stream.ImageOutputStream;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Iterator;
import java.util.Optional;
import java.util.Set;

/**
 * Serviço de validação, otimização e armazenamento das imagens personalizadas dos itens de Pré-pedidos.
 */
@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class PreOrderItemImageService {

    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/gif"
    );

    private static final long MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB
    private static final int MAX_DIMENSION = 1200;
    private static final int MAX_RAW_DIMENSION = 12000;
    private static final long MAX_RAW_PIXELS = 50_000_000L;

    private final PreOrderItemImageRepository preOrderItemImageRepository;
    private final PreOrderItemRepository preOrderItemRepository;
    private final ProductImageRepository productImageRepository;
    private final ProductRepository productRepository;

    @Transactional(readOnly = true)
    public Optional<PreOrderItemImage> getImage(Long itemId) {
        return preOrderItemImageRepository.findById(itemId);
    }

    @CacheEvict(value = "clientPreOrders", allEntries = true)
    public PreOrderItemResponseDTO saveImage(Long itemId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new InvalidPreOrderException("Nenhum arquivo de imagem foi enviado.");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new InvalidPreOrderException("O tamanho da imagem não pode ultrapassar 25MB.");
        }
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_CONTENT_TYPES.contains(contentType.toLowerCase())) {
            throw new InvalidPreOrderException("Formato de imagem inválido. Formatos permitidos: JPG, PNG, WEBP, GIF.");
        }

        PreOrderItem item = preOrderItemRepository.findByIdWithPreOrder(itemId)
                .orElseThrow(() -> new PreOrderNotFoundException("Item de pré-pedido não encontrado (ID: " + itemId + ")."));

        try {
            byte[] bytes = file.getBytes();
            validateImageMagicBytes(bytes);
            validateImageDimensions(bytes);

            byte[] optimizedBytes = optimizeImageIfNeeded(bytes);
            String finalContentType = contentType.toLowerCase();
            if (optimizedBytes != bytes && (finalContentType.contains("jpeg") || finalContentType.contains("jpg"))) {
                finalContentType = "image/jpeg";
            }

            PreOrderItemImage image = preOrderItemImageRepository.findById(itemId)
                    .orElseGet(() -> PreOrderItemImage.builder()
                            .preOrderItemId(itemId)
                            .build());

            image.setImageData(optimizedBytes);
            image.setContentType(finalContentType);
            image.setFileName(file.getOriginalFilename());
            image.setFileSize((long) optimizedBytes.length);

            preOrderItemImageRepository.save(image);

            String endpointUrl = "/api/pre-orders/items/" + itemId + "/image?v=" + System.currentTimeMillis();
            item.setImageSlug(endpointUrl);
            PreOrderItem savedItem = preOrderItemRepository.save(item);

            return new PreOrderItemResponseDTO(savedItem);
        } catch (IOException e) {
            log.error("Erro ao processar imagem para o item de pré-pedido ID {}", itemId, e);
            throw new InvalidPreOrderException("Falha ao processar o arquivo de imagem: " + e.getMessage());
        }
    }

    @CacheEvict(value = "clientPreOrders", allEntries = true)
    public PreOrderItemResponseDTO deleteImage(Long itemId) {
        PreOrderItem item = preOrderItemRepository.findByIdWithPreOrder(itemId)
                .orElseThrow(() -> new PreOrderNotFoundException("Item de pré-pedido não encontrado (ID: " + itemId + ")."));

        if (preOrderItemImageRepository.existsById(itemId)) {
            preOrderItemImageRepository.deleteById(itemId);
        }

        item.setImageSlug("none");
        PreOrderItem savedItem = preOrderItemRepository.save(item);
        return new PreOrderItemResponseDTO(savedItem);
    }

    /**
     * Transfere a foto personalizada de um item de pré-pedido para o produto recém-criado
     * durante a conversão em remessa real, evitando perda da curadoria visual.
     */
    public void copyImageToProductIfPresent(Long preOrderItemId, Product product) {
        if (preOrderItemId == null || product == null || product.getId() == null) {
            return;
        }
        preOrderItemImageRepository.findById(preOrderItemId).ifPresent(source -> {
            ProductImage target = productImageRepository.findById(product.getId())
                    .orElseGet(() -> ProductImage.builder().productId(product.getId()).build());
            target.setImageData(source.getImageData());
            target.setContentType(source.getContentType());
            target.setFileName(source.getFileName());
            target.setFileSize(source.getFileSize());
            productImageRepository.save(target);

            String productImageUrl = "/api/products/" + product.getId() + "/image?v=" + System.currentTimeMillis();
            product.setImageSlug(productImageUrl);
            productRepository.save(product);
        });
    }

    public void deleteImageBinaryIfExists(Long itemId) {
        if (itemId != null && preOrderItemImageRepository.existsById(itemId)) {
            preOrderItemImageRepository.deleteById(itemId);
        }
    }

    private void validateImageMagicBytes(byte[] bytes) {
        if (bytes == null || bytes.length < 12) {
            throw new InvalidPreOrderException("Arquivo inválido ou corrompido.");
        }
        boolean isJpeg = (bytes[0] == (byte) 0xFF && bytes[1] == (byte) 0xD8 && bytes[2] == (byte) 0xFF);
        boolean isPng = (bytes[0] == (byte) 0x89 && bytes[1] == (byte) 0x50 && bytes[2] == (byte) 0x4E && bytes[3] == (byte) 0x47);
        boolean isGif = (bytes[0] == 'G' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == '8');
        boolean isWebp = (bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P');

        if (!isJpeg && !isPng && !isGif && !isWebp) {
            throw new InvalidPreOrderException("O arquivo enviado não possui assinatura válida de imagem (JPEG, PNG, GIF ou WEBP).");
        }
    }

    private void validateImageDimensions(byte[] bytes) {
        try (ImageInputStream iis = ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))) {
            if (iis == null) return;
            Iterator<ImageReader> readers = ImageIO.getImageReaders(iis);
            if (!readers.hasNext()) return;
            ImageReader reader = readers.next();
            try {
                reader.setInput(iis, true, true);
                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                long totalPixels = (long) width * (long) height;
                if (width > MAX_RAW_DIMENSION || height > MAX_RAW_DIMENSION || totalPixels > MAX_RAW_PIXELS) {
                    throw new InvalidPreOrderException(
                            "As dimensões da imagem (" + width + "x" + height + "px) excedem o limite máximo de segurança."
                    );
                }
            } finally {
                reader.dispose();
            }
        } catch (InvalidPreOrderException e) {
            throw e;
        } catch (Exception e) {
            log.debug("Leitura prévia de dimensões não suportada para este formato; prosseguindo.", e);
        }
    }

    private byte[] optimizeImageIfNeeded(byte[] originalBytes) {
        try {
            BufferedImage original = ImageIO.read(new ByteArrayInputStream(originalBytes));
            if (original == null) {
                return originalBytes;
            }
            int width = original.getWidth();
            int height = original.getHeight();
            if (width <= MAX_DIMENSION && height <= MAX_DIMENSION && originalBytes.length <= 400 * 1024) {
                return originalBytes;
            }

            int targetWidth = width;
            int targetHeight = height;
            if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
                if (width > height) {
                    targetHeight = (int) Math.round(((double) height * MAX_DIMENSION) / width);
                    targetWidth = MAX_DIMENSION;
                } else {
                    targetWidth = (int) Math.round(((double) width * MAX_DIMENSION) / height);
                    targetHeight = MAX_DIMENSION;
                }
            }

            boolean hasAlpha = original.getColorModel().hasAlpha();
            BufferedImage scaled = new BufferedImage(
                    targetWidth,
                    targetHeight,
                    hasAlpha ? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB
            );
            Graphics2D g2d = scaled.createGraphics();
            g2d.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            g2d.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            g2d.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g2d.drawImage(original, 0, 0, targetWidth, targetHeight, null);
            g2d.dispose();

            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            if (hasAlpha) {
                ImageIO.write(scaled, "png", baos);
            } else {
                writeCompressedJpeg(scaled, baos, 0.85f);
            }
            byte[] compressed = baos.toByteArray();
            return compressed.length < originalBytes.length ? compressed : originalBytes;
        } catch (Exception e) {
            log.warn("Não foi possível otimizar imagem via ImageIO. Mantendo original.", e);
            return originalBytes;
        }
    }

    private void writeCompressedJpeg(BufferedImage image, ByteArrayOutputStream os, float quality) throws IOException {
        Iterator<ImageWriter> writers = ImageIO.getImageWritersByFormatName("jpg");
        if (!writers.hasNext()) {
            ImageIO.write(image, "jpg", os);
            return;
        }
        ImageWriter writer = writers.next();
        try (ImageOutputStream ios = ImageIO.createImageOutputStream(os)) {
            writer.setOutput(ios);
            ImageWriteParam param = writer.getDefaultWriteParam();
            if (param.canWriteCompressed()) {
                param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
                param.setCompressionQuality(quality);
            }
            writer.write(null, new IIOImage(image, null, null), param);
        } finally {
            writer.dispose();
        }
    }
}
