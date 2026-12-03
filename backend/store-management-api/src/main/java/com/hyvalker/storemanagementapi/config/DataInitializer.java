package com.hyvalker.storemanagementapi.config;

import com.hyvalker.storemanagementapi.model.Operator;
import com.hyvalker.storemanagementapi.model.OperatorRole;
import com.hyvalker.storemanagementapi.repository.OperatorRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

/**
 * Inicializador de dados padrão na inicialização do sistema.
 *
 * <p>Garante a existência das contas iniciais de acesso:
 * <ul>
 *     <li><b>SUPER_ADMIN</b> (Desenvolvedor / Suporte Técnico)</li>
 *     <li><b>ADMIN</b> (Marcelo / Dono da Loja)</li>
 *     <li><b>OPERATOR</b> (Operador de Balcão)</li>
 * </ul>
 * Configurados de forma dinâmica pelo arquivo .env ou variáveis de ambiente.</p>
 */
@Configuration
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final OperatorRepository operatorRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.init.super-admin-username:admin}")
    private String superAdminUsername;

    @Value("${app.init.super-admin-password:}")
    private String superAdminPwd;

    @Value("${app.init.admin-username:marcelo}")
    private String adminUsername;

    @Value("${app.init.admin-password:}")
    private String adminPwd;

    @Value("${app.init.operator-username:operador}")
    private String operatorUsername;

    @Value("${app.init.operator-password:}")
    private String operatorPwd;

    @Value("${app.init.single-admin-mode:false}")
    private boolean singleAdminMode;

    @Value("${app.init.admin-display-name:Marcelo Camargo}")
    private String adminDisplayName;

    @Override
    public void run(String... args) {
        String superUser = (superAdminUsername != null && !superAdminUsername.isBlank()) ? superAdminUsername.trim() : "admin";
        String admUser = (adminUsername != null && !adminUsername.isBlank()) ? adminUsername.trim() : "marcelo";
        String opUser = (operatorUsername != null && !operatorUsername.isBlank()) ? operatorUsername.trim() : "operador";
        String admName = (adminDisplayName != null && !adminDisplayName.isBlank()) ? adminDisplayName.trim() : "Marcelo Camargo";

        if (singleAdminMode) {
            if (operatorRepository.count() == 0) {
                ensureOperatorExists(admUser, admName, OperatorRole.ADMIN, adminPwd, "INITIAL_ADMIN_PASSWORD");
            }
            return;
        }

        // Garante que cada conta essencial exista no banco de dados
        ensureOperatorExists(superUser, "Desenvolvedor / Suporte Técnico", OperatorRole.SUPER_ADMIN, superAdminPwd, "INITIAL_SUPER_ADMIN_PASSWORD");
        ensureOperatorExists(admUser, admName, OperatorRole.ADMIN, adminPwd, "INITIAL_ADMIN_PASSWORD");
        ensureOperatorExists(opUser, "Operador Balcão", OperatorRole.OPERATOR, operatorPwd, "INITIAL_OPERATOR_PASSWORD");

        if (operatorRepository.countByRoleAndActiveTrue(OperatorRole.SUPER_ADMIN) == 0) {
            operatorRepository.findByUsernameIgnoreCase(superUser).ifPresent(admin -> {
                if (admin.getRole() != OperatorRole.SUPER_ADMIN && Boolean.TRUE.equals(admin.getActive())) {
                    admin.setRole(OperatorRole.SUPER_ADMIN);
                    operatorRepository.save(admin);
                    log.info("Operador '{}' promovido para SUPER_ADMIN por ausência de Super Administrador ativo.", superUser);
                }
            });
        }

        rotateLegacyWeakPasswordIfPresent(superUser, "admin123", superAdminPwd);
        rotateLegacyWeakPasswordIfPresent(admUser, "marcelo123", adminPwd);
        rotateLegacyWeakPasswordIfPresent(opUser, "operador123", operatorPwd);
    }

    private void ensureOperatorExists(String username, String displayName, OperatorRole role, String password, String envVarName) {
        if (!operatorRepository.existsByUsernameIgnoreCase(username)) {
            validateBootstrapPassword(envVarName, password);
            Operator op = new Operator();
            op.setName(displayName);
            op.setUsername(username);
            op.setPassword(passwordEncoder.encode(password));
            op.setRole(role);
            op.setActive(true);
            operatorRepository.save(op);
            log.info("Operador inicial '{}' ({}) criado com sucesso.", username, role);
        }
    }

    private void validateBootstrapPassword(String envName, String password) {
        if (password == null || password.isBlank() || password.length() < 8
                || "admin123".equals(password)
                || "marcelo123".equals(password)
                || "operador123".equals(password)) {
            throw new IllegalStateException(
                    "A variável " + envName + " deve ser definida com uma senha forte (mínimo 8 caracteres) e não pode usar senhas padrão fracas.");
        }
    }

    private void rotateLegacyWeakPasswordIfPresent(String username, String legacyWeakPwd, String configuredStrongPwd) {
        if (configuredStrongPwd == null || configuredStrongPwd.isBlank() || configuredStrongPwd.length() < 8
                || legacyWeakPwd.equals(configuredStrongPwd)) {
            return;
        }
        operatorRepository.findByUsernameIgnoreCase(username).ifPresent(op -> {
            if (passwordEncoder.matches(legacyWeakPwd, op.getPassword())) {
                op.setPassword(passwordEncoder.encode(configuredStrongPwd));
                operatorRepository.save(op);
                log.info("Senha legada fraca do operador '{}' substituída automaticamente pela senha configurada no ambiente.", username);
            }
        });
    }
}
