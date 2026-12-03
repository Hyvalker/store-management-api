package com.hyvalker.storemanagementapi.model;

import io.swagger.v3.oas.annotations.media.Schema;

/**
 * Formas de pagamento aceitas pela loja no ponto de venda (PDV):
 * PIX (Pagamento instantâneo via Pix),
 * MONEY (Dinheiro em espécie),
 * DEBIT (Cartão de débito),
 * CREDIT (Cartão de crédito).
 */
@Schema(description = "Formas de pagamento aceitas: PIX, MONEY (Dinheiro), DEBIT (Débito), CREDIT (Crédito).")
public enum PaymentMethod {
    PIX,
    MONEY,
    DEBIT,
    CREDIT
}
