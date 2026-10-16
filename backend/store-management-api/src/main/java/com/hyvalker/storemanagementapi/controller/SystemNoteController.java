package com.hyvalker.storemanagementapi.controller;

import com.hyvalker.storemanagementapi.dto.CreateSystemNoteDTO;
import com.hyvalker.storemanagementapi.dto.SystemNoteResponseDTO;
import com.hyvalker.storemanagementapi.model.NoteStatus;
import com.hyvalker.storemanagementapi.model.NoteType;
import com.hyvalker.storemanagementapi.service.SystemNoteService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@Tag(name = "System Notes", description = "Endpoints para anotações, sugestões e solicitações de fotos do operador")
@RestController
@RequestMapping("/system-notes")
public class SystemNoteController {

    private final SystemNoteService systemNoteService;

    public SystemNoteController(SystemNoteService systemNoteService) {
        this.systemNoteService = systemNoteService;
    }

    @Operation(summary = "Lista todas as anotações do sistema com filtros opcionais")
    @GetMapping
    public ResponseEntity<List<SystemNoteResponseDTO>> listNotes(
            @RequestParam(required = false) NoteStatus status,
            @RequestParam(required = false) NoteType type
    ) {
        return ResponseEntity.ok(systemNoteService.listNotes(status, type));
    }

    @Operation(summary = "Retorna a contagem de anotações pendentes")
    @GetMapping("/pending-count")
    public ResponseEntity<Map<String, Long>> getPendingCount() {
        return ResponseEntity.ok(Map.of("count", systemNoteService.getPendingCount()));
    }

    @Operation(summary = "Cria uma nova anotação, sugestão ou solicitação de foto")
    @PostMapping
    public ResponseEntity<SystemNoteResponseDTO> createNote(
            @Valid @RequestBody CreateSystemNoteDTO dto,
            Authentication authentication
    ) {
        String authName = authentication != null ? authentication.getName() : null;
        SystemNoteResponseDTO created = systemNoteService.createNote(dto, authName);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @Operation(summary = "Marca uma anotação como resolvida")
    @PatchMapping("/{id}/resolve")
    public ResponseEntity<SystemNoteResponseDTO> resolveNote(
            @PathVariable Long id,
            Authentication authentication
    ) {
        String authName = authentication != null ? authentication.getName() : null;
        return ResponseEntity.ok(systemNoteService.resolveNote(id, authName));
    }

    @Operation(summary = "Reabre uma anotação resolvida para pendente")
    @PatchMapping("/{id}/reopen")
    public ResponseEntity<SystemNoteResponseDTO> reopenNote(@PathVariable Long id) {
        return ResponseEntity.ok(systemNoteService.reopenNote(id));
    }

    @Operation(summary = "Remove uma anotação")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteNote(@PathVariable Long id) {
        systemNoteService.deleteNote(id);
        return ResponseEntity.noContent().build();
    }
}
