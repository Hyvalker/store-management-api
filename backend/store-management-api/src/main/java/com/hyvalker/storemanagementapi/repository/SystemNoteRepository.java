package com.hyvalker.storemanagementapi.repository;

import com.hyvalker.storemanagementapi.model.NoteStatus;
import com.hyvalker.storemanagementapi.model.NoteType;
import com.hyvalker.storemanagementapi.model.SystemNote;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SystemNoteRepository extends JpaRepository<SystemNote, Long> {

    List<SystemNote> findAllByOrderByCreatedAtDesc();

    List<SystemNote> findByStatusOrderByCreatedAtDesc(NoteStatus status);

    List<SystemNote> findByTypeOrderByCreatedAtDesc(NoteType type);

    List<SystemNote> findByStatusAndTypeOrderByCreatedAtDesc(NoteStatus status, NoteType type);

    long countByStatus(NoteStatus status);
}
