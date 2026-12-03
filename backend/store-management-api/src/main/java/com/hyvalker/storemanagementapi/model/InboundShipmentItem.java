package com.hyvalker.storemanagementapi.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.ToString;

import java.math.BigDecimal;

@Data
@Entity
@Table(name = "inbound_shipment_items", indexes = {
        @Index(name = "idx_inbound_shipment_items_shipment_id", columnList = "shipment_id"),
        @Index(name = "idx_inbound_shipment_items_product_id", columnList = "product_id")
})
public class InboundShipmentItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "shipment_id", nullable = false)
    private InboundShipment shipment;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(nullable = false)
    private Integer quantity;

    @Column(name = "base_unit_cost", nullable = false, precision = 14, scale = 2)
    private BigDecimal baseUnitCost;

    @Column(name = "effective_unit_cost", nullable = false, precision = 14, scale = 2)
    private BigDecimal effectiveUnitCost;

    @Column(name = "suggested_sale_price", precision = 14, scale = 2)
    private BigDecimal suggestedSalePrice;
}
