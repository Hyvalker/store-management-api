package com.hyvalker.storemanagementapi.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.ToString;

import java.math.BigDecimal;

@Data
@Entity
@Table(name = "pre_order_items", indexes = {
        @Index(name = "idx_pre_order_items_pre_order_id", columnList = "pre_order_id"),
        @Index(name = "idx_pre_order_items_product_id", columnList = "product_id"),
        @Index(name = "idx_pre_order_items_sub_category", columnList = "sub_category")
})
public class PreOrderItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pre_order_id", nullable = false)
    private PreOrder preOrder;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id")
    private Product product;

    @Column(nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private Type type;

    @Enumerated(EnumType.STRING)
    @Column(name = "sub_category", length = 50)
    private SubCategory subCategory;

    @Column(name = "image_slug")
    private String imageSlug;

    @Column
    private String barcode;

    @Column(nullable = false)
    private Integer quantity;

    @Column(name = "base_unit_cost", nullable = false, precision = 14, scale = 2)
    private BigDecimal baseUnitCost = BigDecimal.ZERO;

    @Column(name = "effective_unit_cost", nullable = false, precision = 14, scale = 2)
    private BigDecimal effectiveUnitCost = BigDecimal.ZERO;

    @Column(name = "profit_margin", precision = 14, scale = 2)
    private BigDecimal profitMargin;

    @Column(name = "sale_price", nullable = false, precision = 14, scale = 2)
    private BigDecimal salePrice = BigDecimal.ZERO;

    @Column
    private String notes;
}
