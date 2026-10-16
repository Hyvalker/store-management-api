package com.hyvalker.storemanagementapi.service;

import com.hyvalker.storemanagementapi.dto.ProductResponseDTO;
import com.hyvalker.storemanagementapi.exception.InvalidProductException;
import com.hyvalker.storemanagementapi.exception.ProductNotFoundException;
import com.hyvalker.storemanagementapi.model.Product;
import com.hyvalker.storemanagementapi.model.ProductImage;
import com.hyvalker.storemanagementapi.repository.ProductImageRepository;
import com.hyvalker.storemanagementapi.repository.ProductRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Iterator;
import java.util.Optional;
import java.util.Set;

@Slf4j
@Service
@Transactional
public class ProductImageService {

    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/gif"
    );

    private static final long MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB max upload (phone cameras)
    private static final int MAX_DIMENSION = 1200; // 1200px max dimension for catalog speed

    private final ProductImageRepository productImageRepository;
    private final ProductRepository productRepository;

    public ProductImageService(
            ProductImageRepository productImageRepository,
            ProductRepository productRepository
    ) {
        this.productImageRepository = productImageRepository;
        this.productRepository = productRepository;
    }

    @Transactional(readOnly = true)
    public Optional<ProductImage> getImage(Long productId) {
        return productImageRepository.findById(productId);
    }

    public ProductResponseDTO saveImage(Long productId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new InvalidProductException("Nenhum arquivo de imagem foi enviado.");
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new InvalidProductException("O tamanho da imagem não pode ultrapassar 25MB.");
        }

        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_CONTENT_TYPES.contains(contentType.toLowerCase())) {
            throw new InvalidProductException("Formato de imagem inválido. Formatos permitidos: JPG, PNG, WEBP, GIF.");
        }

        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ProductNotFoundException("Produto não encontrado com ID: " + productId));

        try {
            byte[] bytes = file.getBytes();
            validateImageMagicBytes(bytes);

            // Compress and optimize image to ensure light storage and instant catalog loading
            byte[] optimizedBytes = optimizeImageIfNeeded(bytes, contentType);
            String finalContentType = contentType.toLowerCase();
            if (optimizedBytes != bytes && (finalContentType.contains("jpeg") || finalContentType.contains("jpg"))) {
                finalContentType = "image/jpeg";
            }

            ProductImage productImage = productImageRepository.findById(productId)
                    .orElseGet(() -> ProductImage.builder()
                            .productId(productId)
                            .build());

            productImage.setImageData(optimizedBytes);
            productImage.setContentType(finalContentType);
            productImage.setFileName(file.getOriginalFilename());
            productImage.setFileSize((long) optimizedBytes.length);

            productImageRepository.save(productImage);

            // Set direct endpoint URL with version query to invalidate browser caches
            String endpointUrl = "/api/products/" + productId + "/image?v=" + System.currentTimeMillis();
            product.setImageSlug(endpointUrl);
            Product savedProduct = productRepository.save(product);

            return new ProductResponseDTO(savedProduct);
        } catch (IOException e) {
            log.error("Erro ao processar imagem para o produto ID {}", productId, e);
            throw new InvalidProductException("Falha ao processar o arquivo de imagem: " + e.getMessage());
        }
    }

    private void validateImageMagicBytes(byte[] bytes) {
        if (bytes == null || bytes.length < 12) {
            throw new InvalidProductException("Arquivo inválido ou corrompido.");
        }

        boolean isJpeg = (bytes[0] == (byte) 0xFF && bytes[1] == (byte) 0xD8 && bytes[2] == (byte) 0xFF);
        boolean isPng = (bytes[0] == (byte) 0x89 && bytes[1] == 0x50 && bytes[2] == 0x4E && bytes[3] == 0x47);
        boolean isGif = (bytes[0] == 'G' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == '8');
        boolean isWebp = (bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P');

        if (!isJpeg && !isPng && !isGif && !isWebp) {
            throw new InvalidProductException("O arquivo enviado não possui assinatura válida de imagem (JPEG, PNG, GIF ou WEBP).");
        }
    }

    private byte[] optimizeImageIfNeeded(byte[] originalBytes, String contentType) {
        try {
            BufferedImage original = ImageIO.read(new ByteArrayInputStream(originalBytes));
            if (original == null) {
                // ImageIO cannot decode certain formats natively (e.g. WebP without plugins)
                // In this case, keep the bytes as is (already validated by magic bytes and/or frontend)
                return originalBytes;
            }

            int width = original.getWidth();
            int height = original.getHeight();

            // If already within bounds and under 400KB, do not re-encode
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

    public ProductResponseDTO deleteImage(Long productId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ProductNotFoundException("Produto não encontrado com ID: " + productId));

        if (productImageRepository.existsById(productId)) {
            productImageRepository.deleteById(productId);
        }

        product.setImageSlug("none");
        Product savedProduct = productRepository.save(product);

        return new ProductResponseDTO(savedProduct);
    }
}
