package com.hyvalker.storemanagementapi.service;

import com.hyvalker.storemanagementapi.dto.AquariumNoteResponseDTO;
import com.hyvalker.storemanagementapi.dto.AquariumResponseDTO;
import com.hyvalker.storemanagementapi.dto.ClientCatalogProductDTO;
import com.hyvalker.storemanagementapi.dto.ClientPortalUserDTO;
import com.hyvalker.storemanagementapi.dto.ClientPreOrderItemDTO;
import com.hyvalker.storemanagementapi.dto.WaterParameterTestResponseDTO;
import com.hyvalker.storemanagementapi.exception.AquariumNotFoundException;
import com.hyvalker.storemanagementapi.exception.UserNotFoundException;
import com.hyvalker.storemanagementapi.model.Aquarium;
import com.hyvalker.storemanagementapi.model.User;
import com.hyvalker.storemanagementapi.repository.AquariumRepository;
import com.hyvalker.storemanagementapi.repository.ProductRepository;
import com.hyvalker.storemanagementapi.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.security.authentication.LockedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Serviço de suporte ao portal do cliente (PWA / Meu Aquário).
 * Garante que clientes autenticados por token exclusivo acessem SOMENTE
 * seus próprios aquários, parâmetros e caderno de bordo, e uma vitrine pública
 * sem informações de custos, fornecedores ou dados sensíveis da loja.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ClientPortalService {

    private static final int ATTEMPTS_PER_COOLDOWN = 5;
    private static final long BASE_COOLDOWN_SECONDS = 60L;
    private static final int HIGH_VOLUME_THRESHOLD = 20;
    private static final long HIGH_VOLUME_COOLDOWN_SECONDS = 300L;
    private static final int MAX_TRACKED_KEYS = 10_000;

    private static final Set<String> PUBLIC_SETTING_KEYS = Set.of(
            "STORE_INFO",
            "PAYMENT_DISCOUNTS",
            "WATER_PARAMETER_RULES"
    );

    private final UserRepository userRepository;
    private final AquariumRepository aquariumRepository;
    private final AquariumService aquariumService;
    private final ProductRepository productRepository;
    private final StoreSettingService storeSettingService;
    private final PreOrderService preOrderService;

    private final Map<String, PhoneAttemptState> phoneLoginAttempts = new ConcurrentHashMap<>();

    private static class PhoneAttemptState {
        int failedAttempts;
        Instant cooldownUntil;
        Instant lastAttemptAt;
    }

    @Transactional
    public ClientPortalUserDTO validateToken(String token) {
        if (token == null || token.isBlank()) {
            throw new IllegalArgumentException("Token de acesso não informado.");
        }
        User user = userRepository.findByPortalTokenAndActiveTrue(token.trim())
                .orElseThrow(() -> new UserNotFoundException("Link de acesso inválido ou expirado."));
        return new ClientPortalUserDTO(user);
    }

    @Transactional
    public ClientPortalUserDTO loginByPhone(String rawPhone) {
        return loginByPhone(rawPhone, "unknown");
    }

    @Transactional
    public ClientPortalUserDTO loginByPhone(String rawPhone, String clientIp) {
        String rateKey = (clientIp != null && !clientIp.isBlank()) ? clientIp.trim() : "unknown";
        checkPhoneLoginCooldown(rateKey);

        if (rawPhone == null || rawPhone.isBlank()) {
            throw new IllegalArgumentException("Número de WhatsApp ou telefone obrigatório.");
        }
        String cleanInput = normalizeBrazilianDigits(rawPhone);
        if (cleanInput.length() < 10 || cleanInput.length() > 11) {
            throw new IllegalArgumentException("Informe o número completo com DDD (10 ou 11 dígitos).");
        }

        List<User> activeUsers = userRepository.findByActiveTrue();
        User matchedUser = activeUsers.stream()
                .filter(u -> {
                    if (u.getPhoneNumber() == null) return false;
                    String userPhone = normalizeBrazilianDigits(u.getPhoneNumber());
                    return !userPhone.isEmpty() && userPhone.equals(cleanInput);
                })
                .findFirst()
                .orElse(null);

        if (matchedUser == null) {
            recordFailedPhoneAttempt(rateKey);
            throw new UserNotFoundException(
                    "Nenhum cliente ativo encontrado com este número. Verifique o DDD ou peça para a equipe Bamba Aqua cadastrar seu contato!"
            );
        }

        phoneLoginAttempts.remove(rateKey);

        if (matchedUser.getPortalToken() == null || matchedUser.getPortalToken().isBlank()) {
            matchedUser.setPortalToken(UUID.randomUUID().toString().replace("-", ""));
            matchedUser = userRepository.save(matchedUser);
        }

        return new ClientPortalUserDTO(matchedUser);
    }

    private String normalizeBrazilianDigits(String raw) {
        String digits = raw.replaceAll("\\D", "");
        if ((digits.length() == 12 || digits.length() == 13) && digits.startsWith("55")) {
            return digits.substring(2);
        }
        return digits;
    }

    private void checkPhoneLoginCooldown(String key) {
        PhoneAttemptState state = phoneLoginAttempts.get(key);
        if (state == null) {
            return;
        }
        synchronized (state) {
            Instant now = Instant.now();
            if (state.cooldownUntil != null && now.isBefore(state.cooldownUntil)) {
                long remainingSeconds = Math.max(1L, Duration.between(now, state.cooldownUntil).getSeconds());
                throw new LockedException(
                        "Muitas tentativas incorretas. Aguarde " + remainingSeconds + " segundos antes de tentar novamente."
                );
            }
        }
    }

    private void recordFailedPhoneAttempt(String key) {
        if (phoneLoginAttempts.size() >= MAX_TRACKED_KEYS) {
            Instant cutoff = Instant.now().minusSeconds(3600);
            phoneLoginAttempts.entrySet().removeIf(e ->
                    e.getValue().lastAttemptAt == null || e.getValue().lastAttemptAt.isBefore(cutoff));
            if (phoneLoginAttempts.size() >= MAX_TRACKED_KEYS && !phoneLoginAttempts.containsKey(key)) {
                String firstKey = phoneLoginAttempts.keySet().iterator().next();
                if (firstKey != null) {
                    phoneLoginAttempts.remove(firstKey);
                }
            }
        }
        PhoneAttemptState state = phoneLoginAttempts.computeIfAbsent(key, k -> new PhoneAttemptState());
        synchronized (state) {
            state.failedAttempts++;
            state.lastAttemptAt = Instant.now();
            if (state.failedAttempts % ATTEMPTS_PER_COOLDOWN == 0) {
                long waitSeconds = state.failedAttempts >= HIGH_VOLUME_THRESHOLD
                        ? HIGH_VOLUME_COOLDOWN_SECONDS
                        : BASE_COOLDOWN_SECONDS;
                state.cooldownUntil = state.lastAttemptAt.plusSeconds(waitSeconds);
            }
        }
    }

    public List<AquariumResponseDTO> getAquariums(String token) {
        ClientPortalUserDTO client = validateToken(token);
        return aquariumService.findByUserId(client.getId());
    }

    public List<WaterParameterTestResponseDTO> getWaterTests(String token, Long aquariumId) {
        ClientPortalUserDTO client = validateToken(token);
        Aquarium aquarium = aquariumRepository.findById(aquariumId)
                .orElseThrow(() -> new AquariumNotFoundException("Aquário não encontrado."));

        if (aquarium.getUser() == null || !aquarium.getUser().getId().equals(client.getId())) {
            throw new IllegalArgumentException("Acesso não autorizado para este aquário.");
        }

        return aquariumService.findTestsByAquariumId(aquariumId);
    }

    public List<AquariumNoteResponseDTO> getNotes(String token, Long aquariumId) {
        ClientPortalUserDTO client = validateToken(token);
        Aquarium aquarium = aquariumRepository.findById(aquariumId)
                .orElseThrow(() -> new AquariumNotFoundException("Aquário não encontrado."));

        if (aquarium.getUser() == null || !aquarium.getUser().getId().equals(client.getId())) {
            throw new IllegalArgumentException("Acesso não autorizado para este aquário.");
        }

        return aquariumService.findNotesByAquariumId(aquariumId);
    }

    @Cacheable(value = "clientCatalog", unless = "#result == null || #result.isEmpty()")
    public List<ClientCatalogProductDTO> getCatalogShowcase() {
        return productRepository.findByActiveTrue()
                .stream()
                .map(ClientCatalogProductDTO::new)
                .toList();
    }

    @Cacheable(value = "clientPreOrders", unless = "#result == null || #result.isEmpty()")
    public List<ClientPreOrderItemDTO> getPreOrdersShowcase() {
        return preOrderService.findOpenCatalogItems(null);
    }

    public Map<String, String> getStoreSettings() {
        Map<String, String> all = storeSettingService.findAllAsMap();
        Map<String, String> publicOnly = new LinkedHashMap<>();
        for (String key : PUBLIC_SETTING_KEYS) {
            if (all.containsKey(key)) {
                publicOnly.put(key, all.get(key));
            }
        }
        return publicOnly;
    }
}
