package com.hyvalker.storemanagementapi.dto;

import com.hyvalker.storemanagementapi.model.WaterParameterTest;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * DTO para retorno de teste e medições químicas da água de um aquário.
 */
@Data
@NoArgsConstructor
@Schema(description = "Resultados detalhados de uma análise físico-química da água do aquário.")
public class WaterParameterTestResponseDTO {

    @Schema(description = "Identificador único do teste.", example = "101")
    private Long id;

    @Schema(description = "Identificador do aquário avaliado.", example = "1")
    private Long aquariumId;

    @Schema(description = "Nome do aquário avaliado.", example = "Reef Principal 450L")
    private String aquariumName;

    @Schema(description = "Data e hora da coleta/medição.", example = "2026-04-18T16:00:00")
    private LocalDateTime testDate;

    @Schema(description = "Potencial Hidrogeniônico (pH).", example = "8.2")
    private Double ph;

    @Schema(description = "Nível de Amônia total (NH3/NH4+) em ppm.", example = "0.0")
    private Double ammonia;

    @Schema(description = "Nível de Nitrito (NO2-) em ppm.", example = "0.0")
    private Double nitrite;

    @Schema(description = "Nível de Nitrato (NO3-) em ppm.", example = "5.0")
    private Double nitrate;

    @Schema(description = "Nível de Fosfato (PO4) em ppm.", example = "0.03")
    private Double phosphate;

    @Schema(description = "Reserva Alcalina / Dureza Carbonatada (KH) em dKH.", example = "8.5")
    private Double kh;

    @Schema(description = "Dureza Geral (GH) em dGH.", example = "7.0")
    private Double gh;

    @Schema(description = "Salinidade / Densidade específica (ex: 1025) ou gravidade.", example = "1025.0")
    private Double salinity;

    @Schema(description = "Nível de Cálcio (Ca) em ppm.", example = "430.0")
    private Double calcium;

    @Schema(description = "Nível de Magnésio (Mg) em ppm.", example = "1350.0")
    private Double magnesium;

    @Schema(description = "Temperatura da água em graus Celsius.", example = "25.5")
    private Double temperature;

    @Schema(description = "Nível de Silicato (SiO2) em ppm.", example = "0.1")
    private Double silicate;

    @Schema(description = "Relato inicial fornecido pelo cliente sobre o aquário.", example = "Leve surgimento de algas marrons nas rochas.")
    private String clientReport;

    @Schema(description = "Diagnóstico, conduta e prescrição recomendada pelo especialista.", example = "Subir ligeiramente a circulação e realizar troca de resina mista do deionizador.")
    private String diagnosisNotes;

    @Schema(description = "Data e hora de gravação da análise no sistema.", example = "2026-04-18T16:20:00")
    private LocalDateTime createdAt;

    public WaterParameterTestResponseDTO(WaterParameterTest test) {
        this.id = test.getId();
        this.aquariumId = test.getAquarium() != null ? test.getAquarium().getId() : null;
        this.aquariumName = test.getAquarium() != null ? test.getAquarium().getName() : null;
        this.testDate = test.getTestDate();
        this.ph = test.getPh();
        this.ammonia = test.getAmmonia();
        this.nitrite = test.getNitrite();
        this.nitrate = test.getNitrate();
        this.phosphate = test.getPhosphate();
        this.kh = test.getKh();
        this.gh = test.getGh();
        this.salinity = test.getSalinity();
        this.calcium = test.getCalcium();
        this.magnesium = test.getMagnesium();
        this.temperature = test.getTemperature();
        this.silicate = test.getSilicate();
        this.clientReport = test.getClientReport();
        this.diagnosisNotes = test.getDiagnosisNotes();
        this.createdAt = test.getCreatedAt();
    }
}
