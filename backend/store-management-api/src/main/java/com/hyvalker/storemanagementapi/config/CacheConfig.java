package com.hyvalker.storemanagementapi.config;

import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.concurrent.ConcurrentMapCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.filter.ShallowEtagHeaderFilter;

/**
 * Configuração de Caching de alta performance e cabeçalhos HTTP ETag.
 *
 * <p>Reduz o tempo de resposta das consultas de catálogo para milissegundos e economiza banda
 * de rede retornando HTTP 304 Not Modified para requisições repetidas.</p>
 */
@Configuration
@EnableCaching
public class CacheConfig {

    @Bean
    public CacheManager cacheManager() {
        return new ConcurrentMapCacheManager("clientCatalog", "products_active_entities", "clientPreOrders");
    }

    /**
     * Filtro para geração de cabeçalhos ETag HTTP baseados no hash do payload.
     * Permite aos navegadores e clientes mobile reutilizarem o cache local (HTTP 304).
     */
    @Bean
    public ShallowEtagHeaderFilter shallowEtagHeaderFilter() {
        return new ShallowEtagHeaderFilter();
    }
}
