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
@Table(name = "pre_orders", indexes = {
        @Index(name = "idx_pre_orders_supplier_id", columnList = "supplier_id"),
        @Index(name = "idx_pre_orders_status", columnList = "status"),
        @Index(name = "idx_pre_orders_expected_arrival_date", columnList = "expected_arrival_date")
})
public class PreOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 150)
    private String title;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "supplier_id", nullable = false)
    private Supplier supplier;

    @Column(name = "expected_arrival_date")
    private LocalDate expectedArrivalDate;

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
    private PreOrderStatus status = PreOrderStatus.OPEN;

    @Column(name = "converted_shipment_id")
    private Long convertedShipmentId;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @OneToMany(mappedBy = "preOrder", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<PreOrderItem> items = new ArrayList<>();

    @Version
    @Column(nullable = false, columnDefinition = "bigint default 0")
    private Long version = 0L;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "converted_at")
    private LocalDateTime convertedAt;

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        if (this.status == null) {
            this.status = PreOrderStatus.OPEN;
        }
    }
}
