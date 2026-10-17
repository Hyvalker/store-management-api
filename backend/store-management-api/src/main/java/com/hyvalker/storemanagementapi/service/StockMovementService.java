package com.hyvalker.storemanagementapi.service;

import com.hyvalker.storemanagementapi.model.Product;
import com.hyvalker.storemanagementapi.model.StockMovement;
import com.hyvalker.storemanagementapi.model.StockMovementType;
import com.hyvalker.storemanagementapi.repository.StockMovementRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class StockMovementService {

    private final StockMovementRepository stockMovementRepository;

    public StockMovement createEntry(
            Product product,
            Integer quantity,
            BigDecimal costPrice,
            BigDecimal salePrice,
            BigDecimal profitMargin
    ) {
        StockMovement movement = new StockMovement();

        movement.setProduct(product);
        movement.setQuantity(quantity);
        movement.setType(StockMovementType.ENTRY);
        movement.setCostPrice(costPrice);
        movement.setSalePrice(salePrice);
        movement.setProfitMargin(profitMargin);
        movement.setCreatedAt(LocalDateTime.now());

        return stockMovementRepository.save(movement);
    }

    public StockMovement createMovement(
            Product product,
            Integer quantity,
            StockMovementType type
    ) {
        StockMovement movement = new StockMovement();

        movement.setProduct(product);
        movement.setQuantity(quantity);
        movement.setType(type);
        movement.setCostPrice(product != null ? product.getCostPrice() : null);
        movement.setSalePrice(product != null ? product.getSalePrice() : null);
        movement.setProfitMargin(product != null ? product.getProfitMargin() : null);
        movement.setCreatedAt(LocalDateTime.now());

        return stockMovementRepository.save(movement);
    }

    public StockMovement createLoss(
            Product product,
            Integer quantity,
            String reason
    ) {
        return createLoss(product, quantity, reason, null);
    }

    public StockMovement createLoss(
            Product product,
            Integer quantity,
            String reason,
            BigDecimal customCostPrice
    ) {
        StockMovement movement = new StockMovement();

        movement.setProduct(product);
        movement.setQuantity(quantity);
        movement.setType(StockMovementType.LOSS);

        BigDecimal effectiveCost = (customCostPrice != null && customCostPrice.compareTo(BigDecimal.ZERO) >= 0)
                ? customCostPrice
                : (product != null ? product.getCostPrice() : null);

        movement.setCostPrice(effectiveCost);
        movement.setSalePrice(product != null ? product.getSalePrice() : null);
        movement.setProfitMargin(product != null ? product.getProfitMargin() : null);
        movement.setReason(reason);
        movement.setCreatedAt(LocalDateTime.now());

        return stockMovementRepository.save(movement);
    }

    public List<com.hyvalker.storemanagementapi.dto.StockLossResponseDTO> getLosses() {
        return stockMovementRepository.findByTypeOrderByCreatedAtDesc(StockMovementType.LOSS)
                .stream()
                .map(com.hyvalker.storemanagementapi.dto.StockLossResponseDTO::fromEntity)
                .toList();
    }
}
