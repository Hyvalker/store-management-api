package com.hyvalker.storemanagementapi.model;

import io.swagger.v3.oas.annotations.media.Schema;

/**
 * Bioma ou ecossistema do aquário do cliente:
 * MARINE (Aquário marinho / recife de corais) ou
 * FRESHWATER (Aquário de água doce / plantado / comunitário).
 */
@Schema(description = "Tipo do ecossistema do aquário: MARINE (Marinho) ou FRESHWATER (Água Doce).")
public enum AquariumType {
    MARINE,
    FRESHWATER
}
