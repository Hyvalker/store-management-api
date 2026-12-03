package com.hyvalker.storemanagementapi.repository;

import com.hyvalker.storemanagementapi.model.Aquarium;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AquariumRepository extends JpaRepository<Aquarium, Long> {
    @EntityGraph(attributePaths = {"user"})
    List<Aquarium> findByUserIdOrderByCreatedAtDesc(Long userId);

    @Override
    @EntityGraph(attributePaths = {"user"})
    Optional<Aquarium> findById(Long id);
}
