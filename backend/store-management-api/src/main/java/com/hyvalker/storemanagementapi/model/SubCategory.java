package com.hyvalker.storemanagementapi.model;

import io.swagger.v3.oas.annotations.media.Schema;

/**
 * Subcategorias taxonômicas e mercadológicas do catálogo da loja.
 * Usadas para filtragem, relatórios e classificação automática de espécies.
 */
@Schema(description = "Subcategorias taxonômicas e mercadológicas de produtos e seres vivos.")
public enum SubCategory {
    CORAL("Corais & Anêmonas"),
    MARINE_FISH("Peixes Marinhos"),
    FRESHWATER_FISH("Peixes de Água Doce"),
    MARINE_INVERTEBRATE("Invertebrados Marinhos"),
    FRESHWATER_INVERTEBRATE("Invertebrados de Água Doce"),
    INVERTEBRATE("Invertebrados & Equipe de Limpeza"),
    PLANT("Plantas Aquáticas"),
    OTHER_LIVING("Outros Seres Vivos"),
    EQUIPMENT("Equipamentos"),
    SUPPLY("Suprimentos & Alimentos"),
    OTHER_PRODUCT("Outros Produtos");

    private final String description;

    SubCategory(String description) {
        this.description = description;
    }

    public String getDescription() {
        return description;
    }
}
