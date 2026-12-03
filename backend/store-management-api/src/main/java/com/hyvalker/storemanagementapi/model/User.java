package com.hyvalker.storemanagementapi.model;

import jakarta.persistence.*;
import lombok.Data;
import java.util.UUID;

@Data
@Entity
@Table(name = "users", indexes = {
        @Index(name = "idx_users_active", columnList = "active"),
        @Index(name = "idx_users_portal_token", columnList = "portal_token")
})
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    @Column(nullable = false, unique = true)
    private String email;

    private String address;
    private String phoneNumber;

    private Boolean active = true;

    @Column(name = "portal_token", unique = true, length = 64)
    private String portalToken;

    @PrePersist
    public void ensurePortalToken() {
        if (this.portalToken == null || this.portalToken.isBlank()) {
            this.portalToken = UUID.randomUUID().toString().replace("-", "");
        }
    }
}
