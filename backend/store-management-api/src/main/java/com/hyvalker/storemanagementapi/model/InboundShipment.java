package com.hyvalker.storemanagementapi.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.ToString;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Data
@Entity
@Table(name = "inbound_shipments", indexes = {
        @Index(name = "idx_inbound_shipments_supplier_id", columnList = "supplier_id"),
        @Index(name = "idx_inbound_shipments_status", columnList = "status"),
        @Index(name = "idx_inbound_shipments_date", columnList = "shipment_date")
})
public class InboundShipment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "supplier_id", nullable = false)
    private Supplier supplier;

    @Column(name = "shipment_date", nullable = false)
    private LocalDate shipmentDate;

    @Column(name = "products_total", nullable = false, precision = 14, scale = 2)
    private BigDecimal productsTotal = BigDecimal.ZERO;

    @Column(name = "freight_cost", nullable = false, precision = 14, scale = 2)
    private BigDecimal freightCost = BigDecimal.ZERO;

    @Column(name = "other_costs", nullable = false, precision = 14, scale = 2)
    private BigDecimal otherCosts = BigDecimal.ZERO;

    @Column(name = "total_amount", nullable = false, precision = 14, scale = 2)
    private BigDecimal totalAmount = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private InboundShipmentStatus status = InboundShipmentStatus.PENDING;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @OneToMany(mappedBy = "shipment", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<InboundShipmentItem> items = new ArrayList<>();

    @Version
    @Column(nullable = false, columnDefinition = "bigint default 0")
    private Long version = 0L;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        if (this.status == null) {
            this.status = InboundShipmentStatus.PENDING;
        }
        if (this.shipmentDate == null) {
            this.shipmentDate = LocalDate.now();
        }
    }
}
