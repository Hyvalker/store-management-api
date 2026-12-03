package com.hyvalker.storemanagementapi.service;

import com.hyvalker.storemanagementapi.dto.ChangePasswordRequest;
import com.hyvalker.storemanagementapi.dto.LoginRequest;
import com.hyvalker.storemanagementapi.dto.LoginResponseDTO;
import com.hyvalker.storemanagementapi.dto.OperatorResponseDTO;
import com.hyvalker.storemanagementapi.exception.InvalidOperatorOperationException;
import com.hyvalker.storemanagementapi.exception.OperatorNotFoundException;
import com.hyvalker.storemanagementapi.model.Operator;
import com.hyvalker.storemanagementapi.repository.OperatorRepository;
import com.hyvalker.storemanagementapi.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Serviço responsável pelo fluxo de autenticação, emissão e validação de tokens JWT,
 * proteção progressiva contra ataques de força bruta e autoatendimento de alteração de senha.
 */
@Service
@RequiredArgsConstructor
public class AuthService {

    private static final int ATTEMPTS_PER_COOLDOWN_STEP = 5;
    private static final long BASE_COOLDOWN_SECONDS = 60L;
    private static final int HIGH_VOLUME_THRESHOLD = 50;
    private static final long HIGH_VOLUME_COOLDOWN_SECONDS = 300L;
    private static final int MAX_TRACKED_KEYS = 10_000;

    private final AuthenticationManager authenticationManager;
    private final OperatorRepository operatorRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    private final Map<String, LoginAttemptState> loginAttempts = new ConcurrentHashMap<>();

    private static class LoginAttemptState {
        int failedAttempts;
        Instant cooldownUntil;
        Instant lastAttemptAt;
    }

    /**
     * Fluxo de login com proteção progressiva contra força bruta:
     * <ul>
     *     <li>A cada 5 tentativas falhas consecutivas, aplica um tempo de espera de 1 minuto
     *     (ou 5 minutos a partir de 50 falhas consecutivas).</li>
     *     <li>Não bloqueia permanentemente quem apenas errou a senha algumas vezes.</li>
     * </ul>
     *
     * @param request Credenciais informadas pelo operador.
     * @return DTO com token JWT emitido e dados do operador.
     */
    @Transactional
    public LoginResponseDTO login(LoginRequest request) {
        String normalizedUser = request.getUsername().trim().toLowerCase(Locale.ROOT);
        checkCooldown(normalizedUser);

        final Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.getUsername().trim(), request.getPassword()));
        } catch (AuthenticationException ex) {
            recordFailedAttempt(normalizedUser);
            throw ex;
        }

        loginAttempts.remove(normalizedUser);

        Operator operator = (Operator) authentication.getPrincipal();
        operator.setLastLoginAt(LocalDateTime.now());
        Operator saved = operatorRepository.save(operator);

        String token = jwtService.generateToken(saved);

        return new LoginResponseDTO(
                token,
                "Bearer",
                jwtService.getExpirationMs() / 1000,
                new OperatorResponseDTO(saved));
    }

    private void checkCooldown(String key) {
        LoginAttemptState state = loginAttempts.get(key);
        if (state == null) {
            return;
        }
        synchronized (state) {
            Instant now = Instant.now();
            if (state.cooldownUntil != null && now.isBefore(state.cooldownUntil)) {
                long remainingSeconds = Math.max(1L, Duration.between(now, state.cooldownUntil).getSeconds());
                throw new LockedException(
                        "Muitas tentativas incorretas. Aguarde " + remainingSeconds + " segundos antes de tentar novamente.");
            }
        }
    }

    private void recordFailedAttempt(String key) {
        if (loginAttempts.size() >= MAX_TRACKED_KEYS) {
            Instant cutoff = Instant.now().minusSeconds(3600);
            loginAttempts.entrySet().removeIf(e -> e.getValue().lastAttemptAt == null || e.getValue().lastAttemptAt.isBefore(cutoff));
            if (loginAttempts.size() >= MAX_TRACKED_KEYS) {
                Instant now = Instant.now();
                loginAttempts.entrySet().removeIf(e -> e.getValue().cooldownUntil == null || e.getValue().cooldownUntil.isBefore(now));
            }
            if (loginAttempts.size() >= MAX_TRACKED_KEYS && !loginAttempts.containsKey(key)) {
                String firstKey = loginAttempts.keySet().iterator().next();
                if (firstKey != null) {
                    loginAttempts.remove(firstKey);
                }
            }
        }
        LoginAttemptState state = loginAttempts.computeIfAbsent(key, k -> new LoginAttemptState());
        synchronized (state) {
            state.failedAttempts++;
            state.lastAttemptAt = Instant.now();
            if (state.failedAttempts % ATTEMPTS_PER_COOLDOWN_STEP == 0) {
                long waitSeconds = state.failedAttempts >= HIGH_VOLUME_THRESHOLD
                        ? HIGH_VOLUME_COOLDOWN_SECONDS
                        : BASE_COOLDOWN_SECONDS;
                state.cooldownUntil = state.lastAttemptAt.plusSeconds(waitSeconds);
            }
        }
    }

    /**
     * Retorna a projeção pública dos dados do operador atualmente conectado.
     *
     * @param current Operador autenticado.
     * @return DTO com informações do operador.
     */
    public OperatorResponseDTO me(Operator current) {
        return new OperatorResponseDTO(current);
    }

    /**
     * Altera a senha do próprio operador autenticado após validar a senha atual.
     *
     * @param current Operador autenticado.
     * @param request Dados com a senha atual e nova senha.
     * @throws InvalidOperatorOperationException Se a senha atual for inválida ou igual à nova.
     * @throws OperatorNotFoundException         Se o operador não for localizado.
     */
    @Transactional
    public void changeOwnPassword(Operator current, ChangePasswordRequest request) {
        Operator operator = operatorRepository.findById(current.getId())
                .orElseThrow(() -> new OperatorNotFoundException("Operador não encontrado."));

        // passwordEncoder.matches(senhaDigitada, hashSalvo) -> refaz o hash e compara
        if (!passwordEncoder.matches(request.getCurrentPassword(), operator.getPassword())) {
            throw new InvalidOperatorOperationException("A senha atual está incorreta.");
        }
        if (passwordEncoder.matches(request.getNewPassword(), operator.getPassword())) {
            throw new InvalidOperatorOperationException("A nova senha deve ser diferente da atual.");
        }

        operator.setPassword(passwordEncoder.encode(request.getNewPassword()));
        operatorRepository.save(operator);
    }
}
