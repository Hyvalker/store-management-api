package com.hyvalker.storemanagementapi.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Configuração global do OpenAPI 3.0 / Swagger UI para a Store Management API.
 * <p>
 * Define os metadados da aplicação, esquemas de autenticação Bearer JWT e informações
 * de contato e governança das rotas.
 */
@Configuration
public class OpenApiConfig {

    private static final String BEARER_SCHEME = "bearerAuth";

    /**
     * Define o bean do OpenAPI com metadados detalhados da documentação da API.
     *
     * @return Instância configurada do OpenAPI.
     */
    @Bean
    public OpenAPI storeManagementOpenAp() {
        return new OpenAPI()
                .info(new Info()
                        .title("Store Management API - Loja de Aquarismo & Pet Shop")
                        .description("API REST completa para controle de vendas (PDV), inteligência taxonômica de espécies, "
                                + "gestão de aquários de clientes com histórico de parâmetros químicos da água, controle de inventário físico, "
                                + "perdas/baixas, notas fiscais de fornecedores (XML/DANFE) e relatórios financeiros.")
                        .version("1.0.0")
                        .contact(new Contact()
                                .name("Suporte Store Management")
                                .email("suporte@storemanagement.com"))
                        .license(new License()
                                .name("Proprietário / Uso Comercial Interno")))
                // Adiciona o botão "Authorize" no Swagger UI: cole o token retornado por /auth/login.
                .components(new Components()
                        .addSecuritySchemes(BEARER_SCHEME, new SecurityScheme()
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")
                                .description("Insira o token JWT gerado pelo endpoint /auth/login no formato: Bearer {seu_token}")))
                .addSecurityItem(new SecurityRequirement().addList(BEARER_SCHEME));
    }
}
