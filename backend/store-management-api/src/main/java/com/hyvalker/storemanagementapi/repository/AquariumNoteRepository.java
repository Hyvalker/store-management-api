package com.hyvalker.storemanagementapi.repository;

import com.hyvalker.storemanagementapi.model.AquariumNote;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AquariumNoteRepository extends JpaRepository<AquariumNote, Long> {
    @EntityGraph(attributePaths = {"aquarium"})
    List<AquariumNote> findByAquariumIdOrderByNoteDateDesc(Long aquariumId);

    long countByAquariumId(Long aquariumId);

    @Query("SELECT n.aquarium.id, COUNT(n) FROM AquariumNote n WHERE n.aquarium.id IN :aquariumIds GROUP BY n.aquarium.id")
    List<Object[]> countByAquariumIds(@Param("aquariumIds") List<Long> aquariumIds);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("DELETE FROM AquariumNote n WHERE n.aquarium.id = :aquariumId")
    void deleteByAquariumId(@Param("aquariumId") Long aquariumId);
}
