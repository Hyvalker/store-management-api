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
import java.util.List;
import java.util.stream.Collectors;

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

    @Transactional(readOnly = true)
    public List<AquariumResponseDTO> findByUserId(Long userId) {
        return aquariumRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(a -> new AquariumResponseDTO(
                        a,
                        testRepository.countByAquariumId(a.getId()),
                        noteRepository.countByAquariumId(a.getId())
                ))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public AquariumResponseDTO findById(Long id) {
        Aquarium aquarium = aquariumRepository.findById(id)
                .orElseThrow(() -> new AquariumNotFoundException("Aquário não encontrado com ID: " + id));
        long testCount = testRepository.countByAquariumId(id);
        long noteCount = noteRepository.countByAquariumId(id);
        return new AquariumResponseDTO(aquarium, testCount, noteCount);
    }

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

    @Transactional(readOnly = true)
    public List<WaterParameterTestResponseDTO> findTestsByAquariumId(Long aquariumId) {
        return testRepository.findByAquariumIdOrderByTestDateDesc(aquariumId)
                .stream()
                .map(WaterParameterTestResponseDTO::new)
                .collect(Collectors.toList());
    }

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

    @Transactional
    public void deleteTest(Long testId) {
        if (!testRepository.existsById(testId)) {
            throw new WaterParameterTestNotFoundException("Registro de medição não encontrado com ID: " + testId);
        }
        testRepository.deleteById(testId);
    }

    // --- General Aquarium Journal & Notes ---

    @Transactional(readOnly = true)
    public List<AquariumNoteResponseDTO> findNotesByAquariumId(Long aquariumId) {
        return noteRepository.findByAquariumIdOrderByNoteDateDesc(aquariumId)
                .stream()
                .map(AquariumNoteResponseDTO::new)
                .collect(Collectors.toList());
    }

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
        org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        String currentOperator = (auth != null && auth.isAuthenticated() && !"anonymousUser".equals(auth.getName()))
                ? auth.getName()
                : (request.getAuthorName() != null ? request.getAuthorName() : "Admin");
        note.setAuthorName(currentOperator);
        note.setCreatedAt(LocalDateTime.now());

        AquariumNote saved = noteRepository.save(note);
        return new AquariumNoteResponseDTO(saved);
    }

    @Transactional
    public AquariumNoteResponseDTO updateNote(Long noteId, CreateAquariumNoteRequest request) {
        AquariumNote note = noteRepository.findById(noteId)
                .orElseThrow(() -> new AquariumNoteNotFoundException("Anotação não encontrada com ID: " + noteId));

        if (request.getNoteDate() != null) {
            note.setNoteDate(request.getNoteDate());
        }
        note.setTitle(request.getTitle());
        note.setContent(request.getContent());
        if (request.getAuthorName() != null) {
            note.setAuthorName(request.getAuthorName());
        }

        AquariumNote saved = noteRepository.save(note);
        return new AquariumNoteResponseDTO(saved);
    }

    @Transactional
    public void deleteNote(Long noteId) {
        if (!noteRepository.existsById(noteId)) {
            throw new AquariumNoteNotFoundException("Anotação não encontrada com ID: " + noteId);
        }
        noteRepository.deleteById(noteId);
    }
}
