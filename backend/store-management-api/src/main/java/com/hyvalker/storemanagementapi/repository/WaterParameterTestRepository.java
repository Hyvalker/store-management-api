package com.hyvalker.storemanagementapi.repository;

import com.hyvalker.storemanagementapi.model.WaterParameterTest;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WaterParameterTestRepository extends JpaRepository<WaterParameterTest, Long> {
    @EntityGraph(attributePaths = {"aquarium"})
    List<WaterParameterTest> findByAquariumIdOrderByTestDateDesc(Long aquariumId);

    long countByAquariumId(Long aquariumId);

    @Query("SELECT w.aquarium.id, COUNT(w) FROM WaterParameterTest w WHERE w.aquarium.id IN :aquariumIds GROUP BY w.aquarium.id")
    List<Object[]> countByAquariumIds(@Param("aquariumIds") List<Long> aquariumIds);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("DELETE FROM WaterParameterTest w WHERE w.aquarium.id = :aquariumId")
    void deleteByAquariumId(@Param("aquariumId") Long aquariumId);
}
