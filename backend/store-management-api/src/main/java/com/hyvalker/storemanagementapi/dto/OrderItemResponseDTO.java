package com.hyvalker.storemanagementapi.dto;

import com.hyvalker.storemanagementapi.model.OrderItem;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;

@Data
public class OrderItemResponseDTO {

    @Schema(description = "ID do produto incluído no pedido.", example = "1")
    private Long productId;

    @Schema(description = "Nome do produto incluído no pedido.", example = "Amphiprion ocellaris (peixe-palhaço)")
    private String productName;

    @Schema(description = "Quantidade comprada do produto.", example = "2")
    private Integer quantity;

    @Schema(description = "Preço de venda unitário do produto no momento da compra.", example = "149.90")
    private BigDecimal unitPrice;

    @Schema(description = "Preço de custo unitário do produto no momento da compra.", example = "100.00")
    private BigDecimal unitCost;

    @Schema(description = "Subtotal do item, calculado por quantidade x preço unitário.", example = "299.80")
    private BigDecimal subtotal;

    public OrderItemResponseDTO (OrderItem orderItem) {

        this.productId = orderItem.getProduct().getId();
        this.productName = orderItem.getProduct().getName();
        this.quantity = orderItem.getQuantity();
        this.unitPrice = orderItem.getUnitPrice();
        this.unitCost = isCurrentUserOperatorOnly() ? null : orderItem.getUnitCost();
        this.subtotal = orderItem.getSubtotal();
    }

    private static boolean isCurrentUserOperatorOnly() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) {
            return false;
        }
        if (!auth.isAuthenticated() || auth.getAuthorities() == null || auth.getAuthorities().isEmpty()) {
            return true;
        }
        return auth.getAuthorities().stream().noneMatch(a ->
                "ROLE_ADMIN".equals(a.getAuthority()));
    }
}
