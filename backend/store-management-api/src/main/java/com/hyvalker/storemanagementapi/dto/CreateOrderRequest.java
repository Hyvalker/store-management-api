package com.hyvalker.storemanagementapi.dto;

import com.hyvalker.storemanagementapi.model.PaymentMethod;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotEmpty;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

/**
 * DTO para submissão e criação de um novo pedido de venda.
 */
@Data
@Schema(description = "Dados para criação de um novo pedido de venda na loja.")
public class CreateOrderRequest {

    @Schema(description = "ID do cliente cadastrado para o pedido. Opcional caso seja venda balcão.", example = "1")
    private Long customerId;

    @Schema(description = "Nome do cliente avulso/balcão caso não possua cadastro no sistema.", example = "Marcos Vinícius")
    private String customerName;

    @Schema(description = "Forma de pagamento escolhida (PIX, MONEY, DEBIT, CREDIT).", example = "PIX")
    private PaymentMethod paymentMethod;

    @Schema(description = "Percentual de desconto aplicado no pedido (0 a 100%).", example = "10.0")
    @DecimalMin(value = "0.0", message = "O desconto não pode ser negativo.")
    @DecimalMax(value = "100.0", message = "O desconto não pode ser superior a 100%.")
    private BigDecimal discountPercentage;

    @Schema(description = "Valor final manual da venda definido exclusivamente por um administrador (substitui o desconto percentual automático). Deve ser >= 0 e <= subtotal.", example = "120.00")
    @DecimalMin(value = "0.0", message = "O valor manual da venda não pode ser negativo.")
    private BigDecimal manualTotalPrice;

    @Schema(description = "Indica se o pedido já deve ser finalizado e quitado atomicamente na criação.", example = "true")
    private Boolean paid;

    @Schema(description = "Lista de itens incluídos no pedido.")
    @NotEmpty(message = "O pedido deve conter pelo menos um item.")
    @Valid
    private List<CreateOrderItemRequest> items;

}
