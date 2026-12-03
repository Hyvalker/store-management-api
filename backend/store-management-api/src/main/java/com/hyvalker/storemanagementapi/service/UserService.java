package com.hyvalker.storemanagementapi.service;

import com.hyvalker.storemanagementapi.dto.CreateUserRequest;
import com.hyvalker.storemanagementapi.dto.UserResponseDTO;
import com.hyvalker.storemanagementapi.exception.UserNotFoundException;
import com.hyvalker.storemanagementapi.model.User;
import com.hyvalker.storemanagementapi.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

/**
 * Serviço de regras de negócio para gestão de clientes cadastrados,
 * controle de duplicidade de e-mail e ciclo de vida de ativação/desativação.
 */
@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    /**
     * Retorna todos os clientes com cadastro ativo no sistema.
     *
     * @return Lista de clientes ativos.
     */
    @Transactional(readOnly = true)
    public List<UserResponseDTO> findAll() {
        return findAll(false);
    }

    /**
     * Retorna a relação de clientes com opção de incluir contas desativadas.
     *
     * @param includeInactive Se true, inclui clientes inativos no resultado.
     * @return Lista de clientes.
     */
    @Transactional(readOnly = true)
    public List<UserResponseDTO> findAll(boolean includeInactive) {
        List<User> list = includeInactive ? userRepository.findAll() : userRepository.findByActiveTrue();
        return list.stream()
                .map(UserResponseDTO::new)
                .toList();
    }

    /**
     * Cadastra um novo cliente com validação de e-mail exclusivo e normalização de dados de contato.
     *
     * @param request Dados de cadastro do cliente.
     * @return DTO do cliente cadastrado.
     * @throws IllegalArgumentException Se o e-mail for vazio ou já estiver em uso.
     */
    @Transactional
    public UserResponseDTO create(CreateUserRequest request) {
        String normalizedEmail = request.getEmail() != null ? request.getEmail().trim().toLowerCase() : null;
        if (normalizedEmail == null || normalizedEmail.isBlank()) {
            throw new IllegalArgumentException("O e-mail do cliente é obrigatório.");
        }
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new IllegalArgumentException("Já existe um cliente cadastrado com o e-mail: " + request.getEmail().trim());
        }

        User user = new User();
        user.setName(request.getName() != null ? request.getName().trim() : null);
        user.setEmail(normalizedEmail);
        user.setAddress(request.getAddress() != null ? request.getAddress().trim() : null);
        user.setPhoneNumber(normalizeAndValidatePhone(request.getPhoneNumber()));
        user.setActive(true);

        User savedUser = userRepository.save(user);

        return new UserResponseDTO(savedUser);
    }

    /**
     * Busca um cliente pelo seu identificador único.
     *
     * @param id Identificador do cliente.
     * @return Optional contendo o cliente ou vazio se não existir.
     */
    @Transactional
    public Optional<UserResponseDTO> findById(Long id) {
        return userRepository.findById(id)
                .map(user -> {
                    if (user.getPortalToken() == null || user.getPortalToken().isBlank()) {
                        user.setPortalToken(java.util.UUID.randomUUID().toString().replace("-", ""));
                        user = userRepository.save(user);
                    }
                    return new UserResponseDTO(user);
                });
    }

    /**
     * Atualiza dados de contato de um cliente já existente, verificando unicidade de e-mail.
     *
     * @param id      Identificador do cliente.
     * @param request Novos dados cadastrais.
     * @return Optional com o cliente atualizado ou vazio caso não exista.
     * @throws IllegalArgumentException Se o e-mail já pertencer a outro cliente.
     */
    @Transactional
    public Optional<UserResponseDTO> update(Long id, CreateUserRequest request) {
        return userRepository.findById(id)
                .map(user -> {
                    String normalizedEmail = request.getEmail() != null ? request.getEmail().trim().toLowerCase() : null;
                    if (normalizedEmail == null || normalizedEmail.isBlank()) {
                        throw new IllegalArgumentException("O e-mail do cliente é obrigatório.");
                    }
                    if (userRepository.existsByEmailIgnoreCaseAndIdNot(normalizedEmail, id)) {
                        throw new IllegalArgumentException("Já existe um cliente cadastrado com o e-mail: " + request.getEmail().trim());
                    }

                    user.setName(request.getName() != null ? request.getName().trim() : null);
                    user.setEmail(normalizedEmail);
                    user.setAddress(request.getAddress() != null ? request.getAddress().trim() : null);
                    user.setPhoneNumber(normalizeAndValidatePhone(request.getPhoneNumber()));

                    User savedUser = userRepository.save(user);

                    return new UserResponseDTO(savedUser);
                });
    }

    private String normalizeAndValidatePhone(String rawPhone) {
        if (rawPhone == null || rawPhone.isBlank()) {
            return null;
        }
        String digits = rawPhone.replaceAll("\\D", "");
        if (digits.isBlank()) {
            return null;
        }
        if (digits.length() < 10 || digits.length() > 11) {
            throw new IllegalArgumentException("O telefone do cliente deve conter DDD + número (10 ou 11 dígitos).");
        }
        return digits;
    }

    /**
     * Desativa logicamente um cliente, impedindo a criação de novos pedidos ou aquários.
     *
     * @param id Identificador do cliente a ser desativado.
     * @throws UserNotFoundException Se o cliente não existir.
     */
    @Transactional
    public void deactivateUser(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException("Usuário não encontrado."));
        user.setActive(false);

        userRepository.save(user);
    }

    /**
     * Reativa um cliente desativado para permitir novos atendimentos e compras.
     *
     * @param id Identificador do cliente.
     * @return DTO do cliente reativado.
     * @throws UserNotFoundException    Se o cliente não existir.
     * @throws IllegalArgumentException Se o cliente já estiver ativo.
     */
    @Transactional
    public UserResponseDTO reactivateUser(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException("Usuário não encontrado."));

        if (Boolean.TRUE.equals(user.getActive())) {
            throw new IllegalArgumentException("O cliente já está ativo.");
        }

        user.setActive(true);
        User savedUser = userRepository.save(user);
        return new UserResponseDTO(savedUser);
    }
}
