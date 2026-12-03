package com.hyvalker.storemanagementapi.repository;

import com.hyvalker.storemanagementapi.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    boolean existsByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);
    List<User> findByActiveTrue();
    Optional<User> findByPortalToken(String portalToken);
    Optional<User> findByPortalTokenAndActiveTrue(String portalToken);
}
