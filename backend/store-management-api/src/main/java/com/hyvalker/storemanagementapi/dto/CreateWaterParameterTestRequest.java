package com.hyvalker.storemanagementapi.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * DTO para registro ou atualização de medição dos parâmetros químicos da água de um aquário.
 */
@Data
@Schema(description = "Dados de entrada para registro ou edição de teste químico da água.")
public class CreateWaterParameterTestRequest {

    @Schema(description = "Identificador do aquário (preenchido automaticamente via URL se aplicável).", example = "1")
    private Long aquariumId;

    @Schema(description = "Data e hora em que a amostra foi coletada/testada. Padrão: momento atual.", example = "2026-04-18T16:00:00")
    private LocalDateTime testDate = LocalDateTime.now();

    @Schema(description = "Potencial Hidrogeniônico (pH).", example = "8.2")
    @PositiveOrZero(message = "O pH não pode ser negativo.")
    private Double ph;

    @Schema(description = "Amônia total (NH3/NH4+) em ppm.", example = "0.0")
    @PositiveOrZero(message = "A amônia não pode ser negativa.")
    private Double ammonia;

    @Schema(description = "Nitrito (NO2-) em ppm.", example = "0.0")
    @PositiveOrZero(message = "O nitrito não pode ser negativo.")
    private Double nitrite;

    @Schema(description = "Nitrato (NO3-) em ppm.", example = "5.0")
    @PositiveOrZero(message = "O nitrato não pode ser negativo.")
    private Double nitrate;

    @Schema(description = "Fosfato (PO4) em ppm.", example = "0.03")
    @PositiveOrZero(message = "O fosfato não pode ser negativo.")
    private Double phosphate;

    @Schema(description = "Reserva Alcalina / Dureza Carbonatada (KH) em dKH.", example = "8.5")
    @PositiveOrZero(message = "O KH não pode ser negativo.")
    private Double kh;

    @Schema(description = "Dureza Geral (GH) em dGH.", example = "7.0")
    @PositiveOrZero(message = "O GH não pode ser negativo.")
    private Double gh;

    @Schema(description = "Salinidade / Densidade específica (ex: 1025).", example = "1025.0")
    @PositiveOrZero(message = "A salinidade não pode ser negativa.")
    private Double salinity;

    @Schema(description = "Cálcio (Ca) em ppm.", example = "430.0")
    @PositiveOrZero(message = "O cálcio não pode ser negativo.")
    private Double calcium;

    @Schema(description = "Magnésio (Mg) em ppm.", example = "1350.0")
    @PositiveOrZero(message = "O magnésio não pode ser negativo.")
    private Double magnesium;

    @Schema(description = "Temperatura em graus Celsius.", example = "25.5")
    private Double temperature;

    @Schema(description = "Silicato (SiO2) em ppm.", example = "0.1")
    @PositiveOrZero(message = "O silicato não pode ser negativo.")
    private Double silicate;

    @Schema(description = "Relato inicial fornecido pelo cliente sobre o estado do aquário.", example = "Leve surgimento de algas marrons nas rochas.")
    private String clientReport;

    @Schema(description = "Diagnóstico, conduta e prescrição recomendada pelo especialista.", example = "Subir ligeiramente a circulação e realizar troca de resina mista do deionizador.")
    private String diagnosisNotes;
}
