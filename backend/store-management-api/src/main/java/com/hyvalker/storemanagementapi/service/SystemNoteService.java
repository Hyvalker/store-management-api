package com.hyvalker.storemanagementapi.service;

import com.hyvalker.storemanagementapi.dto.CreateSystemNoteDTO;
import com.hyvalker.storemanagementapi.dto.SystemNoteResponseDTO;
import com.hyvalker.storemanagementapi.exception.SystemNoteNotFoundException;
import com.hyvalker.storemanagementapi.model.NoteStatus;
import com.hyvalker.storemanagementapi.model.NoteType;
import com.hyvalker.storemanagementapi.model.SystemNote;
import com.hyvalker.storemanagementapi.repository.SystemNoteRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Serviço de regras de negócio para comunicação interna da equipe da loja:
 * anotações gerais, solicitações de foto oficial de catálogo e sugestões de itens.
 */
@Service
@Transactional
public class SystemNoteService {

    private final SystemNoteRepository systemNoteRepository;

    public SystemNoteService(SystemNoteRepository systemNoteRepository) {
        this.systemNoteRepository = systemNoteRepository;
    }

    /**
     * Lista as anotações do sistema com base em filtros opcionais de status e tipo.
     *
     * @param status Status desejado (PENDING ou RESOLVED).
     * @param type   Tipo de anotação desejado.
     * @return Lista de anotações em ordem cronológica decrescente.
     */
    @Transactional(readOnly = true)
    public List<SystemNoteResponseDTO> listNotes(NoteStatus status, NoteType type) {
        List<SystemNote> list;
        if (status != null && type != null) {
            list = systemNoteRepository.findByStatusAndTypeOrderByCreatedAtDesc(status, type);
        } else if (status != null) {
            list = systemNoteRepository.findByStatusOrderByCreatedAtDesc(status);
        } else if (type != null) {
            list = systemNoteRepository.findByTypeOrderByCreatedAtDesc(type);
        } else {
            list = systemNoteRepository.findAllByOrderByCreatedAtDesc();
        }
        return list.stream().map(SystemNoteResponseDTO::new).toList();
    }

    /**
     * Cria um novo registro de anotação com autoria vinculada ao operador conectado.
     *
     * @param dto               Dados da anotação.
     * @param authenticatedUser Nome de usuário do operador logado.
     * @return DTO com a anotação salva.
     */
    public SystemNoteResponseDTO createNote(CreateSystemNoteDTO dto, String authenticatedUser) {
        String author = (authenticatedUser != null && !authenticatedUser.isBlank())
                ? authenticatedUser
                : (dto.getAuthorName() != null && !dto.getAuthorName().isBlank() ? dto.getAuthorName() : "Operador");

        SystemNote note = SystemNote.builder()
                .type(dto.getType())
                .title(dto.getTitle().trim())
                .content(dto.getContent() != null ? dto.getContent().trim() : null)
                .productId(dto.getProductId())
                .productName(dto.getProductName() != null ? dto.getProductName().trim() : null)
                .authorName(author)
                .status(NoteStatus.PENDING)
                .createdAt(LocalDateTime.now())
                .build();

        SystemNote saved = systemNoteRepository.save(note);
        return new SystemNoteResponseDTO(saved);
    }

    /**
     * Conclui e encerra uma anotação pendente, marcando data/hora e o operador responsável.
     *
     * @param id         Identificador da anotação.
     * @param resolvedBy Nome do operador responsável pelo encerramento.
     * @return DTO da anotação resolvida.
     * @throws SystemNoteNotFoundException Se a anotação não existir.
     */
    public SystemNoteResponseDTO resolveNote(Long id, String resolvedBy) {
        SystemNote note = systemNoteRepository.findById(id)
                .orElseThrow(() -> new SystemNoteNotFoundException("Anotação não encontrada com ID: " + id));

        note.setStatus(NoteStatus.RESOLVED);
        note.setResolvedAt(LocalDateTime.now());
        note.setResolvedBy(resolvedBy != null && !resolvedBy.isBlank() ? resolvedBy : "Administrador");

        return new SystemNoteResponseDTO(systemNoteRepository.save(note));
    }

    /**
     * Reabre uma anotação encerrada, voltando seu status para PENDING.
     *
     * @param id Identificador da anotação.
     * @return DTO da anotação reaberta.
     * @throws SystemNoteNotFoundException Se a anotação não existir.
     */
    public SystemNoteResponseDTO reopenNote(Long id) {
        SystemNote note = systemNoteRepository.findById(id)
                .orElseThrow(() -> new SystemNoteNotFoundException("Anotação não encontrada com ID: " + id));

        note.setStatus(NoteStatus.PENDING);
        note.setResolvedAt(null);
        note.setResolvedBy(null);

        return new SystemNoteResponseDTO(systemNoteRepository.save(note));
    }

    /**
     * Exclui permanentemente uma anotação do banco de dados.
     *
     * @param id Identificador da anotação.
     * @throws SystemNoteNotFoundException Se a anotação não existir.
     */
    public void deleteNote(Long id) {
        if (!systemNoteRepository.existsById(id)) {
            throw new SystemNoteNotFoundException("Anotação não encontrada com ID: " + id);
        }
        systemNoteRepository.deleteById(id);
    }

    /**
     * Retorna a quantidade total de anotações com status PENDING no sistema.
     *
     * @return Total numérico de pendências em aberto.
     */
    @Transactional(readOnly = true)
    public long getPendingCount() {
        return systemNoteRepository.countByStatus(NoteStatus.PENDING);
    }
}
