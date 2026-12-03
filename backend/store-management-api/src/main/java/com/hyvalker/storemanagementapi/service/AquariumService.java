package com.hyvalker.storemanagementapi.service;

import com.hyvalker.storemanagementapi.dto.*;
import com.hyvalker.storemanagementapi.exception.AquariumNotFoundException;
import com.hyvalker.storemanagementapi.exception.AquariumNoteNotFoundException;
import com.hyvalker.storemanagementapi.exception.UserNotFoundException;
import com.hyvalker.storemanagementapi.exception.WaterParameterTestNotFoundException;
import com.hyvalker.storemanagementapi.model.*;
import com.hyvalker.storemanagementapi.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Serviço de regras de negócio para gestão de aquários de clientes,
 * histórico de medições físico-químicas da água e caderno de bordo de manutenções.
 */
@Service
public class AquariumService {

    private final AquariumRepository aquariumRepository;
    private final WaterParameterTestRepository testRepository;
    private final AquariumNoteRepository noteRepository;
    private final UserRepository userRepository;

    public AquariumService(AquariumRepository aquariumRepository,
                           WaterParameterTestRepository testRepository,
                           AquariumNoteRepository noteRepository,
                           UserRepository userRepository) {
        this.aquariumRepository = aquariumRepository;
        this.testRepository = testRepository;
        this.noteRepository = noteRepository;
        this.userRepository = userRepository;
    }

    /**
     * Busca todos os aquários de um determinado cliente, calculando em lote a contagem de testes e anotações.
     *
     * @param userId Identificador único do cliente.
     * @return Lista de DTOs com dados cadastrais e totalizadores de cada aquário.
     */
    @Transactional(readOnly = true)
    public List<AquariumResponseDTO> findByUserId(Long userId) {
        List<Aquarium> aquariums = aquariumRepository.findByUserIdOrderByCreatedAtDesc(userId);
        if (aquariums.isEmpty()) {
            return Collections.emptyList();
        }

        List<Long> aquariumIds = aquariums.stream().map(Aquarium::getId).toList();
        Map<Long, Long> testCounts = new HashMap<>();
        for (Object[] row : testRepository.countByAquariumIds(aquariumIds)) {
            testCounts.put((Long) row[0], (Long) row[1]);
        }

        Map<Long, Long> noteCounts = new HashMap<>();
        for (Object[] row : noteRepository.countByAquariumIds(aquariumIds)) {
            noteCounts.put((Long) row[0], (Long) row[1]);
        }

        return aquariums.stream()
                .map(a -> new AquariumResponseDTO(
                        a,
                        testCounts.getOrDefault(a.getId(), 0L),
                        noteCounts.getOrDefault(a.getId(), 0L)
                ))
                .collect(Collectors.toList());
    }

    /**
     * Busca os dados cadastrais de um aquário específico pelo ID.
     *
     * @param id Identificador único do aquário.
     * @return DTO contendo detalhes do aquário e seus respectivos contadores.
     * @throws AquariumNotFoundException Se o aquário não existir.
     */
    @Transactional(readOnly = true)
    public AquariumResponseDTO findById(Long id) {
        Aquarium aquarium = aquariumRepository.findById(id)
                .orElseThrow(() -> new AquariumNotFoundException("Aquário não encontrado com ID: " + id));
        long testCount = testRepository.countByAquariumId(id);
        long noteCount = noteRepository.countByAquariumId(id);
        return new AquariumResponseDTO(aquarium, testCount, noteCount);
    }

    /**
     * Cadastra um novo aquário vinculado a um cliente ativo.
     *
     * @param request Dados de cadastro do aquário.
     * @return DTO do aquário criado.
     * @throws UserNotFoundException    Se o cliente não for encontrado.
     * @throws IllegalArgumentException Se o cliente estiver com cadastro inativo.
     */
    @Transactional
    public AquariumResponseDTO create(CreateAquariumRequest request) {
        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new UserNotFoundException("Cliente não encontrado com ID: " + request.getUserId()));

        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new IllegalArgumentException("Não é possível cadastrar aquário para um cliente inativo: " + user.getName());
        }

        Aquarium aquarium = new Aquarium();
        aquarium.setUser(user);
        aquarium.setName(request.getName());
        aquarium.setType(request.getType() != null ? request.getType() : com.hyvalker.storemanagementapi.model.AquariumType.MARINE);
        aquarium.setVolumeLiters(request.getVolumeLiters());
        aquarium.setDescription(request.getDescription());
        aquarium.setCreatedAt(LocalDateTime.now());

        Aquarium saved = aquariumRepository.save(aquarium);
        return new AquariumResponseDTO(saved, 0, 0);
    }

    /**
     * Atualiza as informações de um aquário existente.
     *
     * @param id      Identificador único do aquário a ser atualizado.
     * @param request Novos dados cadastrais.
     * @return DTO com os dados do aquário atualizado.
     * @throws AquariumNotFoundException Se o aquário não existir.
     */
    @Transactional
    public AquariumResponseDTO update(Long id, CreateAquariumRequest request) {
        Aquarium aquarium = aquariumRepository.findById(id)
                .orElseThrow(() -> new AquariumNotFoundException("Aquário não encontrado com ID: " + id));

        aquarium.setName(request.getName());
        if (request.getType() != null) {
            aquarium.setType(request.getType());
        }
        aquarium.setVolumeLiters(request.getVolumeLiters());
        aquarium.setDescription(request.getDescription());

        Aquarium saved = aquariumRepository.save(aquarium);
        long testCount = testRepository.countByAquariumId(id);
        long noteCount = noteRepository.countByAquariumId(id);
        return new AquariumResponseDTO(saved, testCount, noteCount);
    }

    /**
     * Exclui um aquário e todas as medições químicas e anotações vinculadas em cascata.
     *
     * @param id Identificador único do aquário a remover.
     * @throws AquariumNotFoundException Se o aquário não existir.
     */
    @Transactional
    public void delete(Long id) {
        if (!aquariumRepository.existsById(id)) {
            throw new AquariumNotFoundException("Aquário não encontrado com ID: " + id);
        }
        testRepository.deleteByAquariumId(id);
        noteRepository.deleteByAquariumId(id);
        aquariumRepository.deleteById(id);
    }

    // --- Water Parameter Tests ---

    /**
     * Lista todas as análises físico-químicas da água de um determinado aquário em ordem cronológica decrescente.
     *
     * @param aquariumId Identificador do aquário.
     * @return Lista de medições químicas registradas.
     */
    @Transactional(readOnly = true)
    public List<WaterParameterTestResponseDTO> findTestsByAquariumId(Long aquariumId) {
        return testRepository.findByAquariumIdOrderByTestDateDesc(aquariumId)
                .stream()
                .map(WaterParameterTestResponseDTO::new)
                .collect(Collectors.toList());
    }

    /**
     * Registra uma nova medição de parâmetros de água para o aquário.
     *
     * @param request Dados e valores químicos aferidos na amostra de água.
     * @return DTO da medição registrada.
     * @throws AquariumNotFoundException Se o aquário não existir.
     * @throws IllegalArgumentException  Se o cliente proprietário estiver inativo.
     */
    @Transactional
    public WaterParameterTestResponseDTO createTest(CreateWaterParameterTestRequest request) {
        if (request.getAquariumId() == null) {
            throw new IllegalArgumentException("O ID do aquário é obrigatório.");
        }
        Aquarium aquarium = aquariumRepository.findById(request.getAquariumId())
                .orElseThrow(() -> new AquariumNotFoundException("Aquário não encontrado com ID: " + request.getAquariumId()));

        if (aquarium.getUser() != null && Boolean.FALSE.equals(aquarium.getUser().getActive())) {
            throw new IllegalArgumentException("Não é possível registrar parâmetros de água para um cliente inativo.");
        }

        WaterParameterTest test = new WaterParameterTest();
        test.setAquarium(aquarium);
        test.setTestDate(request.getTestDate() != null ? request.getTestDate() : LocalDateTime.now());
        test.setPh(request.getPh());
        test.setAmmonia(request.getAmmonia());
        test.setNitrite(request.getNitrite());
        test.setNitrate(request.getNitrate());
        test.setPhosphate(request.getPhosphate());
        test.setKh(request.getKh());
        test.setGh(request.getGh());
        test.setSalinity(request.getSalinity());
        test.setCalcium(request.getCalcium());
        test.setMagnesium(request.getMagnesium());
        test.setTemperature(request.getTemperature());
        test.setSilicate(request.getSilicate());
        test.setClientReport(request.getClientReport());
        test.setDiagnosisNotes(request.getDiagnosisNotes());
        test.setCreatedAt(LocalDateTime.now());

        WaterParameterTest saved = testRepository.save(test);
        return new WaterParameterTestResponseDTO(saved);
    }

    /**
     * Atualiza os valores e parecer técnico de uma análise química previamente salva.
     *
     * @param testId  Identificador da análise química.
     * @param request Novos valores dos parâmetros químicos.
     * @return DTO com a medição atualizada.
     * @throws WaterParameterTestNotFoundException Se a medição não existir.
     */
    @Transactional
    public WaterParameterTestResponseDTO updateTest(Long testId, CreateWaterParameterTestRequest request) {
        WaterParameterTest test = testRepository.findById(testId)
                .orElseThrow(() -> new WaterParameterTestNotFoundException("Registro de medição não encontrado com ID: " + testId));

        if (request.getTestDate() != null) {
            test.setTestDate(request.getTestDate());
        }
        test.setPh(request.getPh());
        test.setAmmonia(request.getAmmonia());
        test.setNitrite(request.getNitrite());
        test.setNitrate(request.getNitrate());
        test.setPhosphate(request.getPhosphate());
        test.setKh(request.getKh());
        test.setGh(request.getGh());
        test.setSalinity(request.getSalinity());
        test.setCalcium(request.getCalcium());
        test.setMagnesium(request.getMagnesium());
        test.setTemperature(request.getTemperature());
        test.setSilicate(request.getSilicate());
        test.setClientReport(request.getClientReport());
        test.setDiagnosisNotes(request.getDiagnosisNotes());

        WaterParameterTest saved = testRepository.save(test);
        return new WaterParameterTestResponseDTO(saved);
    }

    /**
     * Remove uma análise físico-química de água pelo ID.
     *
     * @param testId Identificador da medição a ser excluída.
     * @throws WaterParameterTestNotFoundException Se a medição não existir.
     */
    @Transactional
    public void deleteTest(Long testId) {
        if (!testRepository.existsById(testId)) {
            throw new WaterParameterTestNotFoundException("Registro de medição não encontrado com ID: " + testId);
        }
        testRepository.deleteById(testId);
    }

    // --- General Aquarium Journal & Notes ---

    /**
     * Retorna a lista de anotações no caderno de bordo de um aquário.
     *
     * @param aquariumId Identificador do aquário.
     * @return Lista de anotações em ordem cronológica decrescente.
     */
    @Transactional(readOnly = true)
    public List<AquariumNoteResponseDTO> findNotesByAquariumId(Long aquariumId) {
        return noteRepository.findByAquariumIdOrderByNoteDateDesc(aquariumId)
                .stream()
                .map(AquariumNoteResponseDTO::new)
                .collect(Collectors.toList());
    }

    /**
     * Cria uma nova anotação técnica no caderno de bordo do aquário.
     *
     * @param request Dados da nova anotação.
     * @return DTO da anotação criada.
     * @throws AquariumNotFoundException Se o aquário não existir.
     * @throws IllegalArgumentException  Se o cliente proprietário estiver inativo.
     */
    @Transactional
    public AquariumNoteResponseDTO createNote(CreateAquariumNoteRequest request) {
        if (request.getAquariumId() == null) {
            throw new IllegalArgumentException("O ID do aquário é obrigatório.");
        }
        Aquarium aquarium = aquariumRepository.findById(request.getAquariumId())
                .orElseThrow(() -> new AquariumNotFoundException("Aquário não encontrado com ID: " + request.getAquariumId()));

        if (aquarium.getUser() != null && Boolean.FALSE.equals(aquarium.getUser().getActive())) {
            throw new IllegalArgumentException("Não é possível adicionar anotações para um cliente inativo.");
        }

        AquariumNote note = new AquariumNote();
        note.setAquarium(aquarium);
        note.setNoteDate(request.getNoteDate() != null ? request.getNoteDate() : LocalDateTime.now());
        note.setTitle(request.getTitle());
        note.setContent(request.getContent());
        note.setAuthorName(resolveAuthenticatedAuthorName(request.getAuthorName()));
        note.setCreatedAt(LocalDateTime.now());

        AquariumNote saved = noteRepository.save(note);
        return new AquariumNoteResponseDTO(saved);
    }

    /**
     * Atualiza o título, texto ou data de uma anotação existente no caderno de bordo.
     *
     * @param noteId  Identificador da anotação.
     * @param request Novos dados da anotação.
     * @return DTO com a anotação atualizada.
     * @throws AquariumNoteNotFoundException Se a anotação não existir.
     */
    @Transactional
    public AquariumNoteResponseDTO updateNote(Long noteId, CreateAquariumNoteRequest request) {
        AquariumNote note = noteRepository.findById(noteId)
                .orElseThrow(() -> new AquariumNoteNotFoundException("Anotação não encontrada com ID: " + noteId));

        if (request.getNoteDate() != null) {
            note.setNoteDate(request.getNoteDate());
        }
        note.setTitle(request.getTitle());
        note.setContent(request.getContent());
        if (note.getAuthorName() == null || note.getAuthorName().isBlank()) {
            note.setAuthorName(resolveAuthenticatedAuthorName(request.getAuthorName()));
        }

        AquariumNote saved = noteRepository.save(note);
        return new AquariumNoteResponseDTO(saved);
    }

    /**
     * Resolve o nome do autor da anotação com base no operador autenticado ou fallback informado.
     *
     * @param fallback Nome alternativo caso o operador não esteja autenticado.
     * @return Nome final atribuído à autoria.
     */
    private String resolveAuthenticatedAuthorName(String fallback) {
        org.springframework.security.core.Authentication auth =
                org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && !"anonymousUser".equals(auth.getName())) {
            if (auth.getPrincipal() instanceof Operator op && op.getName() != null && !op.getName().isBlank()) {
                return op.getName();
            }
            return auth.getName();
        }
        return (fallback != null && !fallback.isBlank()) ? fallback.trim() : "Admin";
    }

    /**
     * Remove permanentemente uma anotação do caderno de bordo.
     *
     * @param noteId Identificador da anotação a ser excluída.
     * @throws AquariumNoteNotFoundException Se a anotação não existir.
     */
    @Transactional
    public void deleteNote(Long noteId) {
        if (!noteRepository.existsById(noteId)) {
            throw new AquariumNoteNotFoundException("Anotação não encontrada com ID: " + noteId);
        }
        noteRepository.deleteById(noteId);
    }
}
