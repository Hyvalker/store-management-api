package com.hyvalker.storemanagementapi.service;

import com.hyvalker.storemanagementapi.dto.CreateOrderItemRequest;
import com.hyvalker.storemanagementapi.dto.CreateOrderRequest;
import com.hyvalker.storemanagementapi.dto.OrderResponseDTO;
import com.hyvalker.storemanagementapi.exception.*;
import com.hyvalker.storemanagementapi.model.*;
import com.hyvalker.storemanagementapi.repository.OrderRepository;
import com.hyvalker.storemanagementapi.repository.ProductRepository;
import com.hyvalker.storemanagementapi.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

/**
 * Serviço de regras de negócio para pedidos de venda no ponto de venda (PDV),
 * liquidação imediata ou pendente, cálculo de subtotais e descontos comerciais,
 * baixa de estoque físico e estornos/cancelamentos auditados.
 */
@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final StockMovementService stockMovementService;

    @Autowired(required = false)
    private StoreSettingService storeSettingService;

    /**
     * Processa e registra a abertura ou conclusão de um novo pedido de venda.
     * <p>
     * Se o pedido for marcado como pago (paid = true), o estoque dos itens é decrementado atomicamente
     * com lock pessimista no banco de dados para evitar condições de corrida (deadlocks / overselling).
     *
     * @param request Dados do pedido contendo lista de itens, cliente e pagamento.
     * @return DTO com os detalhes do pedido gerado.
     * @throws InvalidOrderException     Se o pedido não possuir itens ou tiver dados inconsistentes.
     * @throws InsufficientStockException Se o estoque de algum item for inferior à quantidade solicitada.
     */
    @CacheEvict(value = {"products_active_entities", "clientCatalog"}, allEntries = true)
    @Transactional
    public OrderResponseDTO createOrder(CreateOrderRequest request) {
        return createOrder(request, isCurrentUserAdmin());
    }

    /**
     * Processa e registra a abertura ou conclusão de um novo pedido de venda com validação explícita de perfil administrativo.
     * <p>
     * Somente administradores ({@code isAdmin = true}) podem informar um valor final manual ({@code manualTotalPrice}),
     * substituindo o desconto percentual automático da forma de pagamento.
     *
     * @param request Dados do pedido contendo lista de itens, cliente, pagamento e eventual desconto/valor manual.
     * @param isAdmin Indica se o usuário autenticado possui papel {@code ROLE_ADMIN}.
     * @return DTO com os detalhes do pedido gerado.
     * @throws InvalidOrderException      Se o pedido não possuir itens ou tiver dados/valores inconsistentes.
     * @throws AccessDeniedException      Se um operador sem perfil ADMIN tentar informar valor manual.
     * @throws InsufficientStockException Se o estoque de algum item for inferior à quantidade solicitada.
     */
    @CacheEvict(value = {"products_active_entities", "clientCatalog"}, allEntries = true)
    @Transactional
    public OrderResponseDTO createOrder(CreateOrderRequest request, boolean isAdmin) {

        if (request.getItems() == null || request.getItems().isEmpty()) {
            throw new InvalidOrderException("O pedido deve ter pelo menos um item");
        }

        boolean isPaid = Boolean.TRUE.equals(request.getPaid());
        boolean hasManualTotal = request.getManualTotalPrice() != null;

        if (hasManualTotal) {
            if (!isAdmin) {
                throw new AccessDeniedException("Somente administradores podem definir um valor manual para a venda.");
            }
            if (!isPaid) {
                throw new InvalidOrderException("O valor manual só pode ser aplicado em vendas concluídas ou na quitação do pedido.");
            }
            if (request.getManualTotalPrice().compareTo(BigDecimal.ZERO) < 0) {
                throw new InvalidOrderException("O valor manual da venda não pode ser negativo.");
            }
        }

        Order order = new Order();
        order.setCreatedAt(LocalDateTime.now());
        order.setTotalPrice(BigDecimal.ZERO);

        if (isPaid && request.getPaymentMethod() == null) {
            throw new InvalidOrderException("A forma de pagamento é obrigatória para finalizar a venda.");
        }

        if (request.getCustomerId() != null) {
            User customer = userRepository.findById(request.getCustomerId())
                    .orElseThrow(() -> new UserNotFoundException (
                            "Cliente com id " + request.getCustomerId() + " não encontrado."
                    ));
            if (!Boolean.TRUE.equals(customer.getActive())) {
                throw new InvalidOrderException("Não é possível criar pedido para um cliente inativo: " + customer.getName());
            }
            order.setCustomer(customer);
        } else if (request.getCustomerName() != null && !request.getCustomerName().trim().isEmpty()) {
            order.setUnregisteredCustomerName(request.getCustomerName().trim());
        }

        BigDecimal grossTotal = BigDecimal.ZERO;

        // Consolida itens com o mesmo productId e ordena para adquirir locks sempre na mesma ordem (evita deadlocks)
        Map<Long, CreateOrderItemRequest> mergedByProduct = new LinkedHashMap<>();
        List<CreateOrderItemRequest> nullIdItems = new ArrayList<>();
        for (CreateOrderItemRequest rawItem : request.getItems()) {
            if (rawItem.getProductId() == null) {
                nullIdItems.add(rawItem);
            } else {
                mergedByProduct.compute(rawItem.getProductId(), (pid, existing) -> {
                    if (existing == null) {
                        CreateOrderItemRequest copy = new CreateOrderItemRequest();
                        copy.setProductId(pid);
                        copy.setQuantity(rawItem.getQuantity());
                        return copy;
                    }
                    int q1 = existing.getQuantity() != null ? existing.getQuantity() : 0;
                    int q2 = rawItem.getQuantity() != null ? rawItem.getQuantity() : 0;
                    existing.setQuantity(q1 + q2);
                    return existing;
                });
            }
        }
        List<CreateOrderItemRequest> sortedItems = new ArrayList<>(mergedByProduct.values());
        sortedItems.addAll(nullIdItems);
        sortedItems.sort(Comparator.comparing(
                CreateOrderItemRequest::getProductId,
                Comparator.nullsLast(Comparator.naturalOrder())
        ));

        Map<Long, Integer> requestedPerProduct = new HashMap<>();

        for (CreateOrderItemRequest itemRequest : sortedItems) {

            Product product = isPaid
                    ? productRepository.findByIdWithLock(itemRequest.getProductId())
                            .orElseThrow(() -> new ProductNotFoundException("Produto com id " + itemRequest.getProductId() + " não encontrado."))
                    : productRepository.findById(itemRequest.getProductId())
                            .orElseThrow(() -> new ProductNotFoundException("Produto com id " + itemRequest.getProductId() + " não encontrado."));

            if (Boolean.FALSE.equals(product.getActive())) {
                throw new InvalidOrderException("Produto inativo: " + product.getName());
            }

            if (product.getQuantity() == null) {
                throw new InvalidOrderException("Produto sem estoque definido: " + product.getName());
            }

            if (isPaid) {
                if (product.getQuantity() < itemRequest.getQuantity()) {
                    throw new InsufficientStockException("Estoque insuficiente para o produto: " + product.getName());
                }
            } else {
                int accumulated = requestedPerProduct.merge(product.getId(), itemRequest.getQuantity(), Integer::sum);
                if (product.getQuantity() < accumulated) {
                    throw new InsufficientStockException("Estoque insuficiente para o produto: " + product.getName());
                }
            }

            if (product.getSalePrice() == null) {
                throw new InvalidOrderException("Produto sem preço definido: " + product.getName());
            }

            if (product.getCostPrice() == null) {
                throw new InvalidOrderException(
                        "Produto sem preço de custo definido: " + product.getName());
            }

            OrderItem orderItem = new OrderItem();

            orderItem.setOrder(order);
            orderItem.setProduct(product);
            orderItem.setQuantity(itemRequest.getQuantity());

            orderItem.setUnitPrice(product.getSalePrice());
            orderItem.setUnitCost(product.getCostPrice());

            BigDecimal subtotal = product.getSalePrice()
                    .multiply(BigDecimal.valueOf(itemRequest.getQuantity()));

            orderItem.setSubtotal(subtotal);

            order.getItems().add(orderItem);

            grossTotal = grossTotal.add(subtotal);

            if (isPaid) {
                product.setQuantity(product.getQuantity() - itemRequest.getQuantity());
                stockMovementService.createMovement(
                        product,
                        itemRequest.getQuantity(),
                        StockMovementType.SALE
                );
            }
        }

        order.setSubtotalPrice(grossTotal);

        if (isPaid && hasManualTotal) {
            applyManualTotalPrice(order, grossTotal, request.getManualTotalPrice());
            order.setStatus(OrderStatus.PAID);
            order.setPaymentMethod(request.getPaymentMethod());
        } else {
            BigDecimal discountPct = request.getDiscountPercentage() != null ? request.getDiscountPercentage() : BigDecimal.ZERO;
            if (discountPct.compareTo(BigDecimal.ZERO) < 0 || discountPct.compareTo(BigDecimal.valueOf(100)) > 0) {
                throw new InvalidOrderException("O percentual de desconto deve estar entre 0 e 100.");
            }

            if (isPaid) {
                validateOperatorDiscountLimit(request.getPaymentMethod(), discountPct);

                BigDecimal discountAmt = grossTotal.multiply(discountPct)
                        .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
                BigDecimal netTotal = grossTotal.subtract(discountAmt);

                order.setStatus(OrderStatus.PAID);
                order.setDiscountPercentage(discountPct);
                order.setDiscountAmount(discountAmt);
                order.setTotalPrice(netTotal);
                order.setManualPriceOverride(false);
                order.setPaymentMethod(request.getPaymentMethod());
            } else {
                // Pedido pendente: valor cheio sem descontos aplicados.
                // A forma de pagamento e os descontos são definidos e aplicados somente na quitação definitiva.
                order.setStatus(OrderStatus.PENDING);
                order.setDiscountPercentage(BigDecimal.ZERO);
                order.setDiscountAmount(BigDecimal.ZERO);
                order.setTotalPrice(grossTotal);
                order.setManualPriceOverride(false);
                order.setPaymentMethod(null);
            }
        }

        Order savedOrder = orderRepository.save(order);
        return new OrderResponseDTO(savedOrder);
    }

    /**
     * Quita um pedido pendente utilizando as configurações e valores originais do pedido.
     *
     * @param id Identificador único do pedido.
     * @return DTO com o pedido quitado.
     */
    @Transactional
    public OrderResponseDTO payOrder(Long id) {
        return payOrder(id, null, null);
    }

    /**
     * Quita um pedido pendente definindo a forma de pagamento no ato do recebimento.
     *
     * @param id            Identificador único do pedido.
     * @param paymentMethod Forma de pagamento utilizada.
     * @return DTO com o pedido quitado.
     */
    @Transactional
    public OrderResponseDTO payOrder(Long id, PaymentMethod paymentMethod) {
        return payOrder(id, paymentMethod, null);
    }

    /**
     * Quita um pedido pendente, permitindo informar a forma de pagamento e o percentual de desconto concedido.
     * Baixa o estoque físico de forma atômica e auditada.
     *
     * @param id                 Identificador único do pedido.
     * @param paymentMethod      Forma de pagamento adotada.
     * @param discountPercentage Percentual de desconto a aplicar (0 a 100%).
     * @return DTO com o pedido quitado.
     * @throws OrderNotFoundException     Se o pedido não existir.
     * @throws InvalidOrderException      Se o pedido já estiver pago ou cancelado.
     * @throws InsufficientStockException Se o estoque físico for insuficiente no momento da quitação.
     */
    @Transactional
    public OrderResponseDTO payOrder(Long id, PaymentMethod paymentMethod, BigDecimal discountPercentage) {
        return payOrder(id, paymentMethod, discountPercentage, null, isCurrentUserAdmin());
    }

    /**
     * Quita um pedido pendente, permitindo informar a forma de pagamento, percentual de desconto
     * ou valor final manual (restrito a administradores).
     * Baixa o estoque físico de forma atômica e auditada.
     *
     * @param id                 Identificador único do pedido.
     * @param paymentMethod      Forma de pagamento adotada.
     * @param discountPercentage Percentual de desconto a aplicar (0 a 100%).
     * @param manualTotalPrice   Valor final manual da venda (exclusivo para administradores).
     * @param isAdmin            Indica se o usuário autenticado possui papel {@code ROLE_ADMIN}.
     * @return DTO com o pedido quitado.
     * @throws OrderNotFoundException     Se o pedido não existir.
     * @throws AccessDeniedException      Se um operador sem perfil ADMIN tentar informar valor manual.
     * @throws InvalidOrderException      Se o pedido já estiver pago/cancelado ou o valor manual for inválido.
     * @throws InsufficientStockException Se o estoque físico for insuficiente no momento da quitação.
     */
    @CacheEvict(value = {"products_active_entities", "clientCatalog"}, allEntries = true)
    @Transactional
    public OrderResponseDTO payOrder(
            Long id,
            PaymentMethod paymentMethod,
            BigDecimal discountPercentage,
            BigDecimal manualTotalPrice,
            boolean isAdmin
    ) {
        if (manualTotalPrice != null) {
            if (!isAdmin) {
                throw new AccessDeniedException("Somente administradores podem definir um valor manual para a venda.");
            }
            if (manualTotalPrice.compareTo(BigDecimal.ZERO) < 0) {
                throw new InvalidOrderException("O valor manual da venda não pode ser negativo.");
            }
        }

        Order order = orderRepository.findByIdWithLock(id)
                .or(() -> orderRepository.findById(id))
                .orElseThrow(() -> new OrderNotFoundException(
                        "Pedido não encontrado."
                ));

        if (order.getStatus() == OrderStatus.CANCELED) {
            throw new InvalidOrderException(
                    "Não é possível pagar um pedido cancelado."
            );
        }

        if (order.getStatus() == OrderStatus.PAID) {
            throw new InvalidOrderException(
                    "O pedido já foi pago."
            );
        }

        if (order.getPaymentMethod() == null && paymentMethod == null) {
            throw new InvalidOrderException("A forma de pagamento é obrigatória para finalizar a quitação do pedido.");
        }

        if (paymentMethod != null) {
            order.setPaymentMethod(paymentMethod);
        }

        if (manualTotalPrice != null) {
            BigDecimal grossTotal = resolveOrderGrossTotal(order);
            applyManualTotalPrice(order, grossTotal, manualTotalPrice);
        } else if (discountPercentage != null) {
            if (discountPercentage.compareTo(BigDecimal.ZERO) < 0 || discountPercentage.compareTo(BigDecimal.valueOf(100)) > 0) {
                throw new InvalidOrderException("O percentual de desconto deve estar entre 0 e 100.");
            }
            validateOperatorDiscountLimit(order.getPaymentMethod(), discountPercentage);

            BigDecimal grossTotal = resolveOrderGrossTotal(order);

            BigDecimal discountAmt = grossTotal.multiply(discountPercentage)
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            BigDecimal netTotal = grossTotal.subtract(discountAmt);

            order.setDiscountPercentage(discountPercentage);
            order.setDiscountAmount(discountAmt);
            order.setTotalPrice(netTotal);
            order.setManualPriceOverride(false);
        }

        List<OrderItem> sortedItems = new ArrayList<>(order.getItems());
        sortedItems.sort(Comparator.comparing(
                item -> item.getProduct() != null ? item.getProduct().getId() : null,
                Comparator.nullsLast(Comparator.naturalOrder())
        ));

        for (OrderItem item : sortedItems) {
            Product product = productRepository.findByIdWithLock(item.getProduct().getId())
                    .orElse(item.getProduct());

            if (!Boolean.TRUE.equals(product.getActive())) {
                throw new InvalidOrderException(
                        "Produto inativo: " + product.getName()
                );
            }

            if (product.getQuantity() == null) {
                throw new InvalidOrderException(
                        "Produto sem estoque definido: " + product.getName()
                );
            }

            if (product.getQuantity() < item.getQuantity()) {
                throw new InsufficientStockException(
                        "Estoque insuficiente para o produto: " + product.getName()
                );
            }

            product.setQuantity(
                    product.getQuantity() - item.getQuantity()
            );

            stockMovementService.createMovement(
                    product,
                    item.getQuantity(),
                    StockMovementType.SALE
            );
        }

        order.setStatus(OrderStatus.PAID);

        Order savedOrder = orderRepository.save(order);

        return new OrderResponseDTO(savedOrder);
    }

    /**
     * Retorna todos os pedidos da loja em ordem cronológica decrescente.
     *
     * @return Lista completa de pedidos.
     */
    @Transactional(readOnly = true)
    public List<OrderResponseDTO> findAll() {
        return findAll(null, null, null);
    }

    /**
     * Retorna todos os pedidos pertencentes a um determinado cliente.
     *
     * @param customerId Identificador único do cliente.
     * @return Lista dos pedidos do cliente.
     */
    @Transactional(readOnly = true)
    public List<OrderResponseDTO> findByCustomerId(Long customerId) {
        return findAll(customerId, null, null);
    }

    /**
     * Consulta pedidos aplicando filtros combinados por cliente e intervalo de datas.
     *
     * @param customerId ID opcional do cliente.
     * @param from       Data/hora inicial opcional.
     * @param to         Data/hora final opcional.
     * @return Lista dos pedidos filtrados.
     */
    @Transactional(readOnly = true)
    public List<OrderResponseDTO> findAll(Long customerId, LocalDateTime from, LocalDateTime to) {
        LocalDateTime effectiveFrom = from != null ? from : (to != null ? LocalDateTime.of(1970, 1, 1, 0, 0, 0) : null);
        LocalDateTime effectiveTo = to != null ? to : (from != null ? LocalDateTime.of(2099, 12, 31, 23, 59, 59) : null);

        List<Order> orders;
        if (customerId != null && effectiveFrom != null && effectiveTo != null) {
            orders = orderRepository.findByCustomerIdAndCreatedAtBetweenOrderByCreatedAtDesc(customerId, effectiveFrom, effectiveTo);
        } else if (customerId != null) {
            orders = orderRepository.findByCustomerIdOrderByCreatedAtDesc(customerId);
        } else if (effectiveFrom != null && effectiveTo != null) {
            orders = orderRepository.findByCreatedAtBetweenOrderByCreatedAtDesc(effectiveFrom, effectiveTo);
        } else {
            orders = orderRepository.findAllByOrderByCreatedAtDesc();
        }

        return orders.stream()
                .map(OrderResponseDTO::new)
                .toList();
    }

    /**
     * Busca um pedido de venda pelo seu identificador único.
     *
     * @param id Identificador do pedido.
     * @return Optional contendo o pedido localizado ou vazio se não existir.
     */
    @Transactional(readOnly = true)
    public Optional<OrderResponseDTO> findById(Long id) {
        return orderRepository.findById(id)
                .map(OrderResponseDTO::new);
    }

    /**
     * Cancela um pedido com privilégio administrativo padrão.
     *
     * @param id Identificador do pedido.
     * @return DTO com o pedido cancelado.
     */
    @Transactional
    public OrderResponseDTO cancelOrder(Long id) {
        return cancelOrder(id, true);
    }

    /**
     * Cancela um pedido de venda. Se o pedido estava quitado (PAID), devolve o estoque dos itens
     * ao inventário gerando movimentações do tipo RETURN, exigindo perfil de administrador.
     *
     * @param id      Identificador único do pedido a ser cancelado.
     * @param isAdmin Indica se o operador requisitante possui privilégio de administrador.
     * @return DTO com o pedido cancelado.
     * @throws OrderNotFoundException        Se o pedido não existir.
     * @throws OrderAlreadyCanceledException Se o pedido já estiver cancelado.
     * @throws AccessDeniedException         Se um operador sem perfil ADMIN tentar estornar pedido pago.
     */
    @CacheEvict(value = {"products_active_entities", "clientCatalog"}, allEntries = true)
    @Transactional
    public OrderResponseDTO cancelOrder(Long id, boolean isAdmin) {

        Order order = orderRepository.findByIdWithLock(id)
                .or(() -> orderRepository.findById(id))
                .orElseThrow(() -> new OrderNotFoundException("Pedido não encontrado."));

        if (order.getStatus() == OrderStatus.CANCELED) {
            throw new OrderAlreadyCanceledException("O pedido já foi cancelado.");
        }

        if (order.getStatus() == OrderStatus.PAID) {
            if (!isAdmin) {
                throw new AccessDeniedException("Somente administradores podem estornar pedidos já pagos.");
            }

            List<OrderItem> sortedItems = new ArrayList<>(order.getItems());
            sortedItems.sort(Comparator.comparing(
                    item -> item.getProduct() != null ? item.getProduct().getId() : null,
                    Comparator.nullsLast(Comparator.naturalOrder())
            ));

            for (OrderItem item : sortedItems) {

                Product product = productRepository.findByIdWithLock(item.getProduct().getId())
                        .orElse(item.getProduct());

                int currentQty = product.getQuantity() != null ? product.getQuantity() : 0;
                product.setQuantity(currentQty + item.getQuantity());
                productRepository.save(product);

                stockMovementService.createMovement(
                        product,
                        item.getQuantity(),
                        StockMovementType.RETURN
                );
            }
        }

        order.setStatus(OrderStatus.CANCELED);

        Order savedOrder = orderRepository.save(order);
        
        return new OrderResponseDTO(savedOrder);
    }

    /**
     * Aplica um valor final manual à venda (exclusivo para administradores), validando limites
     * e derivando automaticamente o desconto nominal e percentual equivalente para manter consistência contábil.
     *
     * @param order            Entidade do pedido sendo finalizada ou quitada.
     * @param grossTotal       Subtotal bruto dos itens do pedido.
     * @param manualTotalPrice Valor final desejado pelo administrador.
     */
    private void applyManualTotalPrice(Order order, BigDecimal grossTotal, BigDecimal manualTotalPrice) {
        BigDecimal normalizedGross = grossTotal != null
                ? grossTotal.setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal normalizedManual = manualTotalPrice.setScale(2, RoundingMode.HALF_UP);

        if (normalizedManual.compareTo(BigDecimal.ZERO) < 0) {
            throw new InvalidOrderException("O valor manual da venda não pode ser negativo.");
        }
        if (normalizedManual.compareTo(normalizedGross) > 0) {
            throw new InvalidOrderException(
                    "O valor manual da venda não pode ser superior ao subtotal dos itens (R$ " + normalizedGross + ")."
            );
        }

        BigDecimal discountAmt = normalizedGross.subtract(normalizedManual).setScale(2, RoundingMode.HALF_UP);
        BigDecimal effectiveDiscountPct = normalizedGross.compareTo(BigDecimal.ZERO) > 0
                ? discountAmt.multiply(BigDecimal.valueOf(100)).divide(normalizedGross, 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        order.setSubtotalPrice(normalizedGross);
        order.setDiscountPercentage(effectiveDiscountPct);
        order.setDiscountAmount(discountAmt);
        order.setTotalPrice(normalizedManual);
        order.setManualPriceOverride(true);
    }

    /**
     * Resolve o subtotal bruto de um pedido pendente, recalculando a partir dos itens caso o campo ainda não esteja preenchido.
     *
     * @param order Pedido alvo.
     * @return Valor bruto consolidado.
     */
    private BigDecimal resolveOrderGrossTotal(Order order) {
        BigDecimal grossTotal = order.getSubtotalPrice();
        if (grossTotal == null || grossTotal.compareTo(BigDecimal.ZERO) <= 0) {
            grossTotal = order.getItems().stream()
                    .map(item -> item.getSubtotal() != null
                            ? item.getSubtotal()
                            : (item.getUnitPrice() != null
                                    ? item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity()))
                                    : BigDecimal.ZERO))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            if (grossTotal.compareTo(BigDecimal.ZERO) <= 0 && order.getTotalPrice() != null) {
                grossTotal = order.getTotalPrice();
            }
            order.setSubtotalPrice(grossTotal);
        }
        return grossTotal;
    }

    /**
     * Verifica no contexto de segurança atual se o operador autenticado possui papel {@code ROLE_ADMIN}.
     */
    private boolean isCurrentUserAdmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.getAuthorities() != null && auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }

    /**
     * Valida se o operador não-administrador está concedendo um desconto acima do teto
     * parametrizado nas configurações da loja para a modalidade de pagamento escolhida.
     *
     * @param paymentMethod Forma de pagamento adotada.
     * @param discountPct   Percentual de desconto solicitado.
     */
    private void validateOperatorDiscountLimit(PaymentMethod paymentMethod, BigDecimal discountPct) {
        if (discountPct == null || discountPct.compareTo(BigDecimal.ZERO) <= 0) {
            return;
        }
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getAuthorities() == null || auth.getAuthorities().isEmpty()) {
            return;
        }
        boolean isStoreAdmin = auth.getAuthorities().stream().anyMatch(a ->
                "ROLE_ADMIN".equals(a.getAuthority()));
        if (isStoreAdmin) {
            return;
        }

        BigDecimal maxAllowed = resolveConfiguredDiscountForMethod(paymentMethod);
        if (discountPct.compareTo(maxAllowed) > 0) {
            throw new AccessDeniedException(
                    "Operadores não têm permissão para aplicar desconto acima do limite configurado para esta forma de pagamento (" + maxAllowed + "%)."
            );
        }
    }

    /**
     * Resolve o limite de desconto permitido para a modalidade de pagamento a partir das configurações globais.
     *
     * @param paymentMethod Modalidade de pagamento.
     * @return Percentual máximo de desconto permitido para operadores de caixa.
     */
    private BigDecimal resolveConfiguredDiscountForMethod(PaymentMethod paymentMethod) {
        if (paymentMethod == null) {
            return BigDecimal.ZERO;
        }
        BigDecimal defaultMax = switch (paymentMethod) {
            case PIX -> BigDecimal.valueOf(10);
            case MONEY -> BigDecimal.valueOf(5);
            case DEBIT, CREDIT -> BigDecimal.ZERO;
        };
        if (storeSettingService == null) {
            return defaultMax;
        }
        String jsonKey = switch (paymentMethod) {
            case PIX -> "pix";
            case MONEY -> "money";
            case DEBIT -> "debit";
            case CREDIT -> "credit";
        };
        return storeSettingService.findByKey("PAYMENT_DISCOUNTS")
                .map(dto -> {
                    String val = dto.getValue();
                    if (val == null) return defaultMax;
                    Matcher m = Pattern.compile("\"" + jsonKey + "\"\\s*:\\s*([0-9]+(?:\\.[0-9]+)?)").matcher(val);
                    if (m.find()) {
                        try {
                            return new BigDecimal(m.group(1));
                        } catch (NumberFormatException ignored) {
                            return defaultMax;
                        }
                    }
                    return defaultMax;
                })
                .orElse(defaultMax);
    }
}
