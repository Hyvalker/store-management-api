package com.hyvalker.storemanagementapi.service;

import com.hyvalker.storemanagementapi.dto.CreateOperatorRequest;
import com.hyvalker.storemanagementapi.dto.OperatorResponseDTO;
import com.hyvalker.storemanagementapi.dto.ResetPasswordRequest;
import com.hyvalker.storemanagementapi.dto.UpdateOperatorRequest;
import com.hyvalker.storemanagementapi.exception.InvalidOperatorOperationException;
import com.hyvalker.storemanagementapi.exception.OperatorNotFoundException;
import com.hyvalker.storemanagementapi.model.Operator;
import com.hyvalker.storemanagementapi.model.OperatorRole;
import com.hyvalker.storemanagementapi.repository.OperatorRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

/**
 * Serviço de regras de negócio para gestão de operadores (usuários do sistema),
 * papéis de autorização (ADMIN, SUPER_ADMIN, OPERATOR) e regras de proteção para impedir
 * autoexclusão ou perda total de administradores do sistema.
 */
@Service
@RequiredArgsConstructor
public class OperatorService {

    private final OperatorRepository operatorRepository;
    private final PasswordEncoder passwordEncoder;

    /**
     * Lista todos os operadores cadastrados, priorizando ativos e em ordem alfabética.
     *
     * @return Lista de projeções públicas dos operadores.
     */
    @Transactional(readOnly = true)
    public List<OperatorResponseDTO> findAll() {
        return operatorRepository.findAllByOrderByActiveDescNameAsc()
                .stream()
                .map(OperatorResponseDTO::new)
                .toList();
    }

    /**
     * Cria um novo operador sem operador autenticado vinculado (fallback para setup/seeds).
     *
     * @param request Dados do operador.
     * @return DTO do operador criado.
     */
    @Transactional
    public OperatorResponseDTO create(CreateOperatorRequest request) {
        return create(request, null);
    }

    /**
     * Cadastra um novo operador garantindo unicidade de username e checagem de privilégios para Super Admin.
     *
     * @param request Dados do novo operador.
     * @param current Operador autenticado requisitante.
     * @return DTO do operador cadastrado.
     * @throws AccessDeniedException             Se um não-SuperAdmin tentar criar outro SuperAdmin.
     * @throws InvalidOperatorOperationException Se o login já estiver em uso.
     */
    @Transactional
    public OperatorResponseDTO create(CreateOperatorRequest request, Operator current) {
        if (request.getRole() == OperatorRole.SUPER_ADMIN && !isSuperAdmin(current)) {
            throw new AccessDeniedException("Apenas um Super Administrador pode criar contas com perfil Super Admin.");
        }

        String username = normalizeUsername(request.getUsername());

        if (operatorRepository.existsByUsernameIgnoreCase(username)) {
            throw new InvalidOperatorOperationException("Já existe um operador com o usuário \"" + username + "\".");
        }

        Operator operator = new Operator();
        operator.setName(request.getName().trim());
        operator.setUsername(username);
        operator.setPassword(passwordEncoder.encode(request.getPassword())); // salva só o HASH
        operator.setRole(request.getRole());
        operator.setActive(true);

        return new OperatorResponseDTO(operatorRepository.save(operator));
    }

    /**
     * Atualiza os dados de um operador garantindo que o sistema nunca fique sem administradores ativos
     * e que um usuário não revogue o próprio acesso.
     *
     * @param id      Identificador do operador a atualizar.
     * @param request Novos dados do operador.
     * @param current Operador autenticado que está realizando a operação.
     * @return DTO com os dados atualizados.
     */
    @Transactional
    public OperatorResponseDTO update(Long id, UpdateOperatorRequest request, Operator current) {
        Operator operator = findEntity(id);

        if (isTargetSuperAdmin(operator) && !isSuperAdmin(current)) {
            throw new AccessDeniedException("Apenas um Super Administrador pode alterar uma conta Master Admin.");
        }
        if (request.getRole() == OperatorRole.SUPER_ADMIN && !isSuperAdmin(current)) {
            throw new AccessDeniedException("Apenas um Super Administrador pode promover um operador para Super Admin.");
        }

        boolean isCurrentPrivileged = (operator.getRole() == OperatorRole.ADMIN || operator.getRole() == OperatorRole.SUPER_ADMIN);
        boolean isRequestedPrivileged = (request.getRole() == OperatorRole.ADMIN || request.getRole() == OperatorRole.SUPER_ADMIN);

        boolean losesAdminAccess = isCurrentPrivileged
                && Boolean.TRUE.equals(operator.getActive())
                && (!isRequestedPrivileged || !Boolean.TRUE.equals(request.getActive()));

        if (losesAdminAccess) {
            ensureNotSelf(operator, current, "Você não pode remover o seu próprio acesso administrativo.");
            ensureAnotherActiveAdminExists();
        }

        boolean losesSuperAdminAccess = isTargetSuperAdmin(operator)
                && Boolean.TRUE.equals(operator.getActive())
                && (request.getRole() != OperatorRole.SUPER_ADMIN || !Boolean.TRUE.equals(request.getActive()));

        if (losesSuperAdminAccess) {
            ensureNotSelf(operator, current, "Você não pode remover o seu próprio acesso de Super Administrador.");
            ensureAnotherActiveSuperAdminExists();
        }

        operator.setName(request.getName().trim());
        operator.setRole(request.getRole());
        operator.setActive(request.getActive());

        return new OperatorResponseDTO(operatorRepository.save(operator));
    }

    /**
     * Redefine a senha de um operador.
     *
     * @param id      Identificador do operador.
     * @param request Objeto com a nova senha.
     */
    @Transactional
    public void resetPassword(Long id, ResetPasswordRequest request) {
        resetPassword(id, request, null);
    }

    /**
     * Redefine a senha de um operador com validação de privilégios sobre contas Master Admin.
     *
     * @param id      Identificador do operador.
     * @param request Objeto com a nova senha.
     * @param current Operador autenticado requisitante.
     */
    @Transactional
    public void resetPassword(Long id, ResetPasswordRequest request, Operator current) {
        Operator operator = findEntity(id);
        if (isTargetSuperAdmin(operator) && !isSuperAdmin(current)) {
            throw new AccessDeniedException("Apenas um Super Administrador pode redefinir a senha de uma conta Master Admin.");
        }
        operator.setPassword(passwordEncoder.encode(request.getNewPassword()));
        operatorRepository.save(operator);
    }

    /**
     * Desativa um operador do sistema, impedindo novos logins imediatos.
     *
     * @param id      Identificador do operador a desativar.
     * @param current Operador autenticado.
     */
    @Transactional
    public void deactivate(Long id, Operator current) {
        Operator operator = findEntity(id);

        if (isTargetSuperAdmin(operator) && !isSuperAdmin(current)) {
            throw new AccessDeniedException("Apenas um Super Administrador pode desativar uma conta Master Admin.");
        }

        ensureNotSelf(operator, current, "Você não pode desativar a sua própria conta.");
        if (isTargetSuperAdmin(operator) && Boolean.TRUE.equals(operator.getActive())) {
            ensureAnotherActiveSuperAdminExists();
        }
        if ((operator.getRole() == OperatorRole.ADMIN || operator.getRole() == OperatorRole.SUPER_ADMIN)
                && Boolean.TRUE.equals(operator.getActive())) {
            ensureAnotherActiveAdminExists();
        }

        operator.setActive(false);
        operatorRepository.save(operator);
    }

    // ===================== auxiliares =====================

    private boolean isTargetSuperAdmin(Operator target) {
        return target != null && (target.getRole() == OperatorRole.SUPER_ADMIN
                || "admin".equalsIgnoreCase(target.getUsername()));
    }

    private boolean isSuperAdmin(Operator current) {
        return current != null && (current.getRole() == OperatorRole.SUPER_ADMIN
                || "admin".equalsIgnoreCase(current.getUsername()));
    }

    private Operator findEntity(Long id) {
        return operatorRepository.findById(id)
                .orElseThrow(() -> new OperatorNotFoundException("Operador não encontrado."));
    }

    private void ensureNotSelf(Operator target, Operator current, String message) {
        if (current != null && target.getId().equals(current.getId())) {
            throw new InvalidOperatorOperationException(message);
        }
    }

    /** Garante que o sistema nunca fique sem nenhum administrador ativo (senão ninguém mais gerencia). */
    private void ensureAnotherActiveAdminExists() {
        long privilegedCount = operatorRepository.countByRoleAndActiveTrue(OperatorRole.ADMIN)
                + operatorRepository.countByRoleAndActiveTrue(OperatorRole.SUPER_ADMIN);
        if (privilegedCount <= 1) {
            throw new InvalidOperatorOperationException("O sistema precisa ter pelo menos um administrador ativo no sistema.");
        }
    }

    private void ensureAnotherActiveSuperAdminExists() {
        long superAdminCount = operatorRepository.countByRoleAndActiveTrue(OperatorRole.SUPER_ADMIN);
        if (superAdminCount <= 1) {
            throw new InvalidOperatorOperationException("O sistema precisa manter pelo menos um Super Administrador ativo.");
        }
    }

    private String normalizeUsername(String username) {
        return username.trim().toLowerCase(Locale.ROOT);
    }
}
