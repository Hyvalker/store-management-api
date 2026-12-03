package com.hyvalker.storemanagementapi.config;

import com.hyvalker.storemanagementapi.security.JwtAuthenticationFilter;
import com.hyvalker.storemanagementapi.security.JwtService;
import com.hyvalker.storemanagementapi.security.RestAccessDeniedHandler;
import com.hyvalker.storemanagementapi.security.RestAuthenticationEntryPoint;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

/**
 * Configuração CENTRAL de segurança da API. É aqui que se define:
 * <ul>
 *     <li>quais rotas são públicas e quais exigem login;</li>
 *     <li>quais rotas exigem o papel ADMIN;</li>
 *     <li>que a API é "stateless" (sem sessão no servidor — cada requisição traz seu token);</li>
 *     <li>onde o nosso filtro JWT entra na cadeia de filtros.</li>
 * </ul>
 */
@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtService jwtService;
    private final UserDetailsService userDetailsService;
    private final RestAuthenticationEntryPoint authenticationEntryPoint;
    private final RestAccessDeniedHandler accessDeniedHandler;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                // CSRF protege apps que usam COOKIE de sessão. Como usamos token no header
                // Authorization (que o navegador não envia sozinho), CSRF não se aplica.
                .csrf(AbstractHttpConfigurer::disable)

                // Usa o bean CorsConfigurationSource definido em CorsConfig.
                .cors(Customizer.withDefaults())

                // STATELESS: o servidor não guarda sessão. Quem você é vem SEMPRE do token.
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

                // Desliga os mecanismos padrão (popup de usuário/senha e formulário HTML de login).
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)

                // Respostas JSON padronizadas para 401 (não autenticado) e 403 (sem permissão).
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint(authenticationEntryPoint)
                        .accessDeniedHandler(accessDeniedHandler))

                // ===================== REGRAS DE AUTORIZAÇÃO =====================
                // A ordem importa: a PRIMEIRA regra que casar com a requisição é a aplicada.
                .authorizeHttpRequests(auth -> auth
                        // Preflight do CORS (o navegador manda OPTIONS antes de POST/PUT/etc.)
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                        // Rotas públicas
                        .requestMatchers(HttpMethod.POST, "/auth/login").permitAll()
                        .requestMatchers("/error").permitAll()
                        // Imagens de produtos e pré-pedidos públicas para tags <img> e PDF/encarte do catálogo
                        .requestMatchers(HttpMethod.GET, "/products/*/image").permitAll()
                        .requestMatchers(HttpMethod.HEAD, "/products/*/image").permitAll()
                        .requestMatchers(HttpMethod.GET, "/pre-orders/items/*/image").permitAll()
                        .requestMatchers(HttpMethod.HEAD, "/pre-orders/items/*/image").permitAll()

                        // Portal do Cliente (PWA / Meu Aquário): autenticado via link mágico ou número de WhatsApp
                        .requestMatchers("/client-portal/**").permitAll()

                        // Qualquer operador autenticado pode alterar a própria senha
                        .requestMatchers(HttpMethod.PATCH, "/auth/me/password").authenticated()

                        // Curadoria visual de produtos: operadores e administradores autenticados podem enviar ou remover
                        .requestMatchers(HttpMethod.POST, "/products/*/image").authenticated()
                        .requestMatchers(HttpMethod.DELETE, "/products/*/image").authenticated()

                        // Documentação da API Swagger / OpenAPI (Dev e Administradores)
                        .requestMatchers("/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**").hasAnyRole("SUPER_ADMIN", "ADMIN")

                        // Catálogo sanitizado de pré-pedidos para o gerador de encartes interno (sem custos/fornecedores)
                        .requestMatchers(HttpMethod.GET, "/pre-orders/catalog-items").authenticated()

                        // Somente ADMIN (Lojista / Gerência): gestão de operadores, painel gerencial, notas, fornecedores, remessas e pedidos (pré-remessas)
                        .requestMatchers("/operators/**").hasRole("ADMIN")
                        .requestMatchers("/dashboard/**").hasRole("ADMIN")
                        .requestMatchers("/supplier-invoices/**").hasRole("ADMIN")
                        .requestMatchers("/suppliers/**").hasRole("ADMIN")
                        .requestMatchers("/inbound-shipments/**").hasRole("ADMIN")
                        .requestMatchers("/pre-orders/**").hasRole("ADMIN")

                        // Somente ADMIN: registro e histórico de perdas/baixas de estoque
                        .requestMatchers("/products/stock-loss").hasRole("ADMIN")

                        // Somente ADMIN: edição cadastral (nome, código de barras, subcategoria) e gestão do catálogo de produtos
                        .requestMatchers(HttpMethod.PUT, "/products/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, "/products").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/products/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PATCH, "/products/*/reactivate").hasRole("ADMIN")

                        // Somente ADMIN: desativar e reativar clientes e excluir aquários
                        .requestMatchers(HttpMethod.DELETE, "/users/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PATCH, "/users/*/reactivate").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/aquariums/**").hasRole("ADMIN")

                        // Somente ADMIN: salvar/atualizar configurações globais da loja
                        .requestMatchers(HttpMethod.PUT, "/settings/**").hasRole("ADMIN")

                        // Somente SUPER_ADMIN (Desenvolvedor): resolução, reabertura e exclusão de demandas/anotações do sistema
                        .requestMatchers(HttpMethod.PATCH, "/system-notes/*/resolve").hasRole("SUPER_ADMIN")
                        .requestMatchers(HttpMethod.PATCH, "/system-notes/*/reopen").hasRole("SUPER_ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/system-notes/**").hasRole("SUPER_ADMIN")

                        // Operações de PDV / Vendas e Clientes: restritas à equipe que opera a loja (ADMIN e OPERATOR)
                        .requestMatchers(HttpMethod.POST, "/orders").hasAnyRole("ADMIN", "OPERATOR")
                        .requestMatchers("/orders/**").hasAnyRole("ADMIN", "OPERATOR")
                        .requestMatchers(HttpMethod.POST, "/products/stock-entry").hasAnyRole("ADMIN", "OPERATOR")
                        .requestMatchers("/users/**").hasAnyRole("ADMIN", "OPERATOR")
                        .requestMatchers("/aquariums/**").hasAnyRole("ADMIN", "OPERATOR")

                        // Todo o resto (consulta do catálogo de produtos, fotos, visualização de configurações, criação de anotações) exige estar logado.
                        .anyRequest().authenticated())

                // Coloca o filtro JWT ANTES do filtro padrão de usuário/senha do Spring.
                .addFilterBefore(new JwtAuthenticationFilter(jwtService, userDetailsService),
                        UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    /**
     * BCrypt: algoritmo de hash próprio para senhas. É propositalmente LENTO e usa "salt"
     * aleatório, então a mesma senha gera hashes diferentes e ataques de força bruta ficam caros.
     * Não existe "descriptografar" — no login o BCrypt refaz o hash da senha digitada e compara.
     */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    /**
     * O AuthenticationManager é quem efetivamente valida usuário+senha no login.
     * O Spring Boot o monta automaticamente usando o nosso UserDetailsService + PasswordEncoder.
     */
    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }
}
