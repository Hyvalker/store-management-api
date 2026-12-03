package com.hyvalker.storemanagementapi.model;

import io.swagger.v3.oas.annotations.media.Schema;

/**
 * Classificação raiz do item no catálogo da loja:
 * LIVING (Ser vivo: peixe, coral, invertebrado, planta) ou
 * PRODUCT (Produto inanimado: equipamento, ração, suplemento, acessório).
 */
@Schema(description = "Tipo macro do produto no catálogo da loja: LIVING (Ser Vivo) ou PRODUCT (Mercadoria/Equipamento).")
public enum Type {
    LIVING,
    PRODUCT;
}
