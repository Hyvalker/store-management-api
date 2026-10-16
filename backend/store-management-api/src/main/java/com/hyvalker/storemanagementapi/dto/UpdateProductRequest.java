package com.hyvalker.storemanagementapi.dto;

import com.hyvalker.storemanagementapi.model.SubCategory;
import com.hyvalker.storemanagementapi.model.Type;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class UpdateProductRequest {

    @Schema(description = "Nome do produto.", example = "Peixe-palhaço (Amphiprion ocellaris)")
    @NotBlank(message = "O nome não pode estar em branco.")
    private String name;

    @Schema(description = "Tipo do produto.", example = "LIVING")
    @NotNull(message = "O tipo não pode ser nulo.")
    private Type type;

    @Schema(description = "Subcategoria taxonômica do produto. Opcional (inferida automaticamente caso não informada).", example = "MARINE_FISH")
    private SubCategory subCategory;

    @Schema(description = "Slug de imagem do produto. Opcional.", example = "peixe-palhaco-ocellaris.jpg")
    private String imageSlug;

    @Schema(description = "Preço de custo unitário do produto (ignorado na edição cadastral; alterado apenas via entrada de estoque).", example = "50.00")
    @PositiveOrZero(message = "O preço de custo não pode ser negativo.")
    private BigDecimal costPrice;

    @Schema(description = "Preço final de venda (ignorado na edição cadastral; alterado apenas via entrada de estoque).", example = "85.00")
    @PositiveOrZero(message = "O preço final não pode ser negativo.")
    private BigDecimal salePrice;

    @Schema(description = "Margem de lucro sobre o custo (ignorado na edição cadastral; alterado apenas via entrada de estoque).", example = "70.00")
    @PositiveOrZero(message = "A margem de lucro não pode ser negativa.")
    private BigDecimal profitMargin;

    @Schema(description = "Código de barras ou código interno do produto. Opcional.", example = "7891234567890")
    private String barcode;
}
