package com.hyvalker.storemanagementapi.controller;

import com.hyvalker.storemanagementapi.dto.CreateOrderRequest;
import com.hyvalker.storemanagementapi.dto.OrderResponseDTO;
import com.hyvalker.storemanagementapi.exception.ApiError;
import com.hyvalker.storemanagementapi.exception.OrderNotFoundException;
import com.hyvalker.storemanagementapi.model.OrderStatus;
import com.hyvalker.storemanagementapi.model.PaymentMethod;
import com.hyvalker.storemanagementapi.service.OrderService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Controller responsável pelo processamento de vendas e pedidos no PDV (ponto de venda),
 * incluindo cálculo de descontos, quitação e cancelamentos auditados.
 */
@Tag(name = "Orders", description = "Endpoints para gerenciamento de pedidos de venda, pagamentos e cancelamentos.")
@RequiredArgsConstructor
@RestController
@RequestMapping("/orders")
public class OrderController {

    private final OrderService orderService;

    /**
     * Cria um novo pedido de venda, com validação de estoque, cálculo de subtotal e descontos.
     *
     * @param request Dados do pedido (itens, cliente, pagamento e desconto).
     * @return Pedido cadastrado com status 201 Created.
     */
    @Operation(
            summary = "Cria um novo pedido de venda.",
            description = "Valida a disponibilidade física em estoque, calcula os totais e debita os itens do inventário se o pedido for pago imediatamente."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "201", description = "Pedido criado com sucesso."),
            @ApiResponse(responseCode = "400", description = "Dados inválidos na requisição (ex: lista de itens vazia, desconto ou valor manual fora da faixa).",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Operação restrita a administradores (ex: valor manual ou desconto acima do limite configurado).",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Cliente ou algum produto da lista não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "409", description = "Produto inativo, preço inválido ou estoque insuficiente para atender ao pedido.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PostMapping
    public ResponseEntity<OrderResponseDTO> createOrder(
            @Valid @RequestBody CreateOrderRequest request,
            Authentication authentication) {
        OrderResponseDTO response = orderService.createOrder(request, hasAdminRole(authentication));
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /**
     * Lista todos os pedidos cadastrados, com filtros opcionais por cliente e intervalo de datas.
     *
     * @param customerId ID opcional do cliente para filtragem.
     * @param from       Data/hora inicial opcional (ISO-8601).
     * @param to         Data/hora final opcional (ISO-8601).
     * @return Lista dos pedidos localizados.
     */
    @Operation(
            summary = "Lista todos os pedidos de venda.",
            description = "Recupera a lista de pedidos da loja, permitindo filtros combinados por cliente (customerId) e por intervalo de datas (from/to)."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Pedidos listados com sucesso.")
    })
    @GetMapping
    public List<OrderResponseDTO> findAll(
            @Parameter(description = "Identificador único do cliente para filtro (opcional).", example = "1")
            @RequestParam(required = false) Long customerId,

            @Parameter(description = "Data e hora inicial do período (ISO-8601).", example = "2026-04-01T00:00:00")
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime from,

            @Parameter(description = "Data e hora final do período (ISO-8601).", example = "2026-04-30T23:59:59")
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime to
    ) {
        return orderService.findAll(customerId, from, to);
    }

    /**
     * Lista todos os pedidos pertencentes a um cliente específico, com filtro opcional por período.
     *
     * @param customerId ID do cliente.
     * @param from       Data/hora inicial opcional (ISO-8601).
     * @param to         Data/hora final opcional (ISO-8601).
     * @return Lista dos pedidos do cliente.
     */
    @Operation(
            summary = "Lista pedidos de um cliente específico.",
            description = "Recupera o histórico comercial de compras de determinado cliente com suporte a intervalo de datas."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Pedidos do cliente listados com sucesso.")
    })
    @GetMapping("/customer/{customerId}")
    public List<OrderResponseDTO> findByCustomerId(
            @Parameter(description = "Identificador único do cliente.", example = "1", required = true)
            @PathVariable Long customerId,

            @Parameter(description = "Data e hora inicial do período (ISO-8601).", example = "2026-04-01T00:00:00")
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime from,

            @Parameter(description = "Data e hora final do período (ISO-8601).", example = "2026-04-30T23:59:59")
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime to
    ) {
        return orderService.findAll(customerId, from, to);
    }

    /**
     * Busca um pedido pelo seu identificador único.
     *
     * @param id Identificador do pedido.
     * @return Detalhes completos do pedido e itens vendidos.
     */
    @Operation(
            summary = "Encontra um pedido pelo ID.",
            description = "Retorna os detalhes de um pedido específico incluindo cliente, status, forma de pagamento e itens discriminados."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Pedido encontrado com sucesso."),
            @ApiResponse(responseCode = "404", description = "Pedido não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @GetMapping("/{id}")
    public ResponseEntity<OrderResponseDTO> findById(
            @Parameter(description = "Identificador único do pedido.", example = "1", required = true)
            @PathVariable Long id) {
        OrderResponseDTO response = orderService.findById(id)
                .orElseThrow(() -> new OrderNotFoundException("Pedido não encontrado."));

        return ResponseEntity.ok(response);
    }

    /**
     * Cancela um pedido de venda. Caso o pedido já estivesse pago, apenas administradores têm permissão
     * para estorná-lo e o estoque é devolvido automaticamente.
     *
     * @param id             Identificador único do pedido.
     * @param authentication Dados de autenticação do operador que requisitou o cancelamento.
     * @return Pedido com status cancelado e itens estornados.
     */
    @Operation(
            summary = "Cancela um pedido de venda pelo ID.",
            description = "Estorna o pedido. Se o pedido já estiver PAGO, exige papel de ADMIN ou SUPER_ADMIN para devolução financeira e estorno ao estoque físico."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Pedido cancelado e estoque estornado com sucesso."),
            @ApiResponse(responseCode = "403", description = "Apenas administradores podem estornar pedidos que já foram pagos.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Pedido não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "409", description = "O pedido já se encontra cancelado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PatchMapping("/{id}/cancel")
    public ResponseEntity<OrderResponseDTO> cancelOrder(
            @Parameter(description = "Identificador único do pedido a cancelar.", example = "1", required = true)
            @PathVariable Long id,
            Authentication authentication) {

        OrderResponseDTO response = orderService.cancelOrder(id, hasAdminRole(authentication));

        return ResponseEntity.ok(response);
    }

    /**
     * Confirma o pagamento de um pedido pendente, permitindo atualizar a forma de pagamento, desconto ou valor manual (ADMIN).
     *
     * @param id                 Identificador único do pedido.
     * @param paymentMethod      Forma de pagamento utilizada (PIX, MONEY, DEBIT, CREDIT).
     * @param discountPercentage Percentual de desconto a ser aplicado (0 a 100%).
     * @param manualTotalPrice   Valor final manual da venda (exclusivo para administradores).
     * @param authentication     Dados de autenticação do operador requisitante.
     * @return Pedido quitado com status PAID.
     */
    @Operation(
            summary = "Confirma o pagamento de um pedido pendente.",
            description = "Quita o pedido em aberto, atualiza a forma de pagamento, recalcula desconto (ou aplica valor manual para ADMIN) e baixa o estoque físico dos itens."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Pagamento confirmado com sucesso."),
            @ApiResponse(responseCode = "400", description = "Desconto ou valor manual inválido.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Operação restrita a administradores (ex: valor manual ou desconto acima do limite).",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "404", description = "Pedido não encontrado.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "409", description = "Pedido em estado inválido para quitação ou estoque insuficiente.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = ApiError.class)))
    })
    @PatchMapping("/{id}/pay")
    public ResponseEntity<OrderResponseDTO> payOrder(
            @Parameter(description = "Identificador único do pedido pendente.", example = "1", required = true)
            @PathVariable Long id,

            @Parameter(description = "Forma de pagamento adotada (PIX, MONEY, DEBIT, CREDIT).", example = "PIX")
            @RequestParam(required = false) PaymentMethod paymentMethod,

            @Parameter(description = "Percentual de desconto aplicado no momento da quitação (0 a 100%).", example = "5.0")
            @RequestParam(required = false) BigDecimal discountPercentage,

            @Parameter(description = "Valor final manual da venda (exclusivo para ADMIN; substitui o desconto percentual).", example = "120.00")
            @RequestParam(required = false) BigDecimal manualTotalPrice,

            Authentication authentication) {

        OrderResponseDTO response = orderService.payOrder(
                id,
                paymentMethod,
                discountPercentage,
                manualTotalPrice,
                hasAdminRole(authentication)
        );

        return ResponseEntity.ok(response);
    }

    private boolean hasAdminRole(Authentication authentication) {
        return authentication != null && authentication.getAuthorities().stream()
                .anyMatch(authority -> "ROLE_ADMIN".equals(authority.getAuthority()));
    }
}
