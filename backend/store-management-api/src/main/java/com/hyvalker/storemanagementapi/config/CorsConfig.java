package com.hyvalker.storemanagementapi.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

/**
 * CORS: define quais ORIGENS (sites) podem chamar esta API pelo navegador.
 *
 * <p>Com o Spring Security ativo, o CORS precisa ser configurado como um bean
 * {@link CorsConfigurationSource}, para que a requisição "preflight" (OPTIONS) seja liberada
 * ANTES dos filtros de autenticação. As origens vêm de {@code app.cors.allowed-origins},
 * permitindo configurar o domínio de produção sem alterar código.</p>
 */
@Configuration
public class CorsConfig {

    @Bean
    public CorsConfigurationSource corsConfigurationSource(
            @Value("${app.cors.allowed-origins:*}") List<String> allowedOrigins) {

        CorsConfiguration config = new CorsConfiguration();
        if (allowedOrigins.contains("*") || allowedOrigins.stream().anyMatch(o -> o.contains("*"))) {
            config.setAllowedOriginPatterns(List.of("*"));
        } else {
            config.setAllowedOrigins(allowedOrigins);
        }
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS", "HEAD"));
        config.setAllowedHeaders(List.of("*"));
        config.setExposedHeaders(List.of("*"));
        config.setMaxAge(3600L); // navegador pode cachear o preflight por 1h

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}
