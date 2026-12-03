# 🐠 Bamba Aqua — Store Management System

> **Plataforma Full-Stack de gestão comercial, controle de estoque biológico e seco, frente de caixa (PDV), prontuário químico de aquários, entrada de lotes/fornecedores, encomendas e Portal do Cliente (PWA) para lojas especializadas em aquarismo doce e marinho.**

![Status](https://img.shields.io/badge/status-em%20produção-emerald)
![Java](https://img.shields.io/badge/Java-21%20LTS-orange?logo=openjdk)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.0.6-brightgreen?logo=springboot)
![Spring Security](https://img.shields.io/badge/Spring%20Security-6%20(JWT)-green?logo=springsecurity)
![React](https://img.shields.io/badge/React-19.2-blue?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-blue?logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-38bdf8?logo=tailwindcss)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-336791?logo=postgresql)
![Docker](https://img.shields.io/badge/Docker%20Compose-Ready-2496ED?logo=docker)
![PWA](https://img.shields.io/badge/PWA-Installable-5A0FC8?logo=pwa)
![Tests](https://img.shields.io/badge/Tests-JUnit%205%20%2B%20Mockito%20%2B%20H2-brightgreen)

---

## 📌 1. Visão Geral

O **Bamba Aqua Store Management** é um sistema completo em arquitetura **Monorepo** (`backend` + `frontend` + `docker` + `installer`), desenvolvido sob medida para resolver as dores operacionais, biológicas, comerciais e fiscais de uma loja especializada em aquarismo moderno.

Diferente de ERPs genéricos de varejo — que tratam todos os itens como mercadorias idênticas em prateleira —, uma loja de aquarismo opera simultaneamente como:

1. **Ponto de Venda (PDV) Ágil**: Venda rápida no balcão com leitura e geração de código de barras, cálculo de troco, descontos por forma de pagamento e ajuste manual de preço controlado.
2. **Centro de Suporte Químico e Biológico**: Gestão de animais vivos (peixes marinhos/doces, corais, invertebrados, plantas), histórico clínico de aquários dos clientes e calculadora científica do **Método Balling**.
3. **Cadeia de Suprimentos & Encomendas**: Cadastro de fornecedores, conferência de lotes de entrada de mercadorias (*Inbound Shipments*), pré-pedidos/encomendas com fotos (*Pre-Orders*) e gestão de perdas biológicas com calculadora de amortização.
4. **Conformidade Fiscal e Ambiental (IBAMA)**: Leitura automática de notas fiscais de fornecedores em **XML (NF-e)** e **PDF (DANFE)** via Apache PDFBox com custódia segura dos documentos.
5. **Portal do Cliente (PWA — "Meu Aquário")**: Aplicativo web instalável no celular onde o cliente acessa sem senha (via token ou telefone) seus aquários, histórico de testes de água, laudos técnicos, vitrine da loja e encomendas.
6. **Divulgação Comercial**: Gerador de encartes de vitrine em alta resolução (JPEG e PDF) prontos para compartilhamento no WhatsApp e Instagram.

---

## 🏗️ 2. Arquitetura da Solução

O ecossistema é organizado em **Monorepo**, isolando a API REST em Spring Boot, a SPA/PWA em React, os scripts de banco e orquestração Docker, e o empacotador standalone para Windows:

```mermaid
flowchart TD
    Client["📱 Navegador / Celular (PWA) / Leitor Óptico"]

    subgraph Docker["🐳 Docker Compose / Nginx Local"]
        Nginx["🌐 Nginx Proxy Reverso (Gzip + Security Headers)"]
        Frontend["⚛️ Frontend SPA & PWA (React 19 + Vite 8 + Tailwind v4)"]
        Backend["☕ Backend REST API (Spring Boot 4 / Java 21 + Cache)"]
        Database[("🐘 PostgreSQL 17 Alpine")]
    end

    Client -->|HTTP| Nginx
    Nginx -->|Estáticos, SPA & Service Worker| Frontend
    Nginx -->|Proxy /api/* & /products/*/image| Backend
    Backend -->|Spring Data JPA / HikariCP| Database
```

### 🛠️ Stack Tecnológica

| Camada | Tecnologia | Destaques |
| :--- | :--- | :--- |
| **Backend** | Java 21 LTS + Spring Boot 4.0.6 | Spring Security 6 (Stateless JWT HMAC-SHA256), Spring Data JPA, Hibernate, Spring Cache, Bean Validation, Springdoc OpenAPI 3, Apache PDFBox 3.0.4 |
| **Frontend** | React 19.2 + TypeScript 6.0 + Vite 8 | Tailwind CSS v4, React Router DOM v7 (code-splitting com `lazy`), Axios, Lucide React, `jsbarcode`, `jspdf`, `html-to-image`, PWA (`manifest.webmanifest` + `sw.js`) |
| **Banco de Dados** | PostgreSQL 17 Alpine | Transações ACID, bloqueio otimista (`@Version`), índices parciais e compostos, armazenamento binário (`bytea`) para imagens e documentos fiscais |
| **Infra & DevOps** | Docker & Docker Compose + Nginx | Build multi-stage, Nginx como Proxy Reverso com Gzip e headers de segurança, healthchecks, scripts de seed (`ps1`/`sh`) e guia de túnel seguro |
| **Distribuição Desktop** | Inno Setup + PowerShell (`installer/windows/`) | Instalador standalone para Windows com Nginx embarcado, atalhos de início/parada e rotina automática de backup local |
| **Testes** | JUnit 5 + Mockito + H2 Database | Suíte de testes unitários e de serviço executada em banco H2 100% isolado |

---

## 🌟 3. Principais Módulos e Funcionalidades

### 🛒 3.1. Frente de Caixa & Vendas de Balcão (PDV / POS)
- **Busca Ultra-Rápida**: Pesquisa reativa sem distinção de acentos ou caracteres especiais (`searchUtils`), além de leitura direta de código de barras.
- **Atendimento Flexível**: Venda vinculada a cliente cadastrado (com histórico) ou cliente avulso (*walk-in*).
- **Múltiplos Meios de Pagamento**: Dinheiro (com cálculo automático de troco), PIX, Cartão de Débito e Cartão de Crédito.
- **Descontos & Ajuste Manual**: Descontos automáticos parametrizáveis por forma de pagamento e suporte a ajuste manual de preço (`manualPriceOverride`) devidamente rastreado.
- **Consistência Transacional**: Baixa atômica de estoque em lote (`@Transactional`) com bloqueio otimista (`@Version`), quitação de pedidos pendentes e cancelamento/estorno com devolução automática ao estoque.

### 🐟 3.2. Catálogo Biológico/Seco & Impressão de Etiquetas
- **Classificação Taxonômica Estrita** ([`CATALOG_TAXONOMY_RULES.md`](./CATALOG_TAXONOMY_RULES.md)):
  - `LIVING` (Vivos): Peixes Marinhos, Peixes de Água Doce, Corais & Anêmonas, Invertebrados Marinhos/Doces, Plantas Aquáticas.
  - `PRODUCT` (Secos): Equipamentos, Suprimentos, Rações, Condicionadores, Testes e Medicamentos.
- **Código de Barras & Etiquetas**: Geração automática de código de barras na API (`/products/generate-barcode`) e modal dedicado para visualização SVG e impressão de etiquetas (`jsbarcode`).
- **Reposição & Perdas Biológicas (`StockLoss`)**: Reposição rápida com atualização de custo/margem e registro técnico de baixas por óbito, validade ou avaria.
- **Curadoria Fotográfica**: Upload local com compressão automática no cliente, armazenamento binário e fallback visual estilizado por categoria.

### 🚚 3.3. Fornecedores & Entrada de Mercadorias (`Suppliers` & `Inbound Shipments`)
- **Cadastro de Fornecedores**: Gestão completa de fornecedores (razão social, CNPJ/CPF, contato, observações, ativação/desativação).
- **Lotes de Entrada (*Inbound Shipments*)**: Registro de chegadas de mercadorias/animais em rascunho ou conferência, criação rápida de produtos novos durante o recebimento e finalização do lote com entrada automática em estoque e atualização de custos.

### 📦 3.4. Pré-Pedidos e Encomendas (`Pre-Orders`)
- **Gestão de Encomendas**: Criação de pré-pedidos com múltiplos itens, valores estimados, upload de fotos por item e acompanhamento de status.
- **Vitrine de Encomendas**: Exposição dos itens disponíveis para encomenda tanto internamente quanto no Portal do Cliente.
- **Conversão em Pedido**: Conversão direta de um pré-pedido aprovado/chegado em pedido oficial da loja.

### 📱 3.5. Portal do Cliente — "Meu Aquário" (PWA)
- **Acesso Simplificado (`/meu-aquario`)**: Acesso sem senha via link exclusivo com `portalToken` ou consulta rápida por número de telefone cadastrado.
- **Experiência Mobile Instalável**: Configurado como **PWA** (`manifest.webmanifest`, ícones dedicados e `sw.js`), podendo ser instalado na tela inicial do celular.
- **Funcionalidades do Cliente**: Visualização dos próprios aquários, histórico de parâmetros de água com badges de diagnóstico, laudos/prescrições do diário técnico, catálogo público da loja e vitrine de pré-pedidos.

### 🧪 3.6. CRM de Clientes, Prontuário Químico & Calculadora Balling
- **Múltiplos Aquários por Cliente**: Litragem líquida, tipo (`MARINE` ou `FRESHWATER`) e características da fauna/flora.
- **Testes de Parâmetros de Água**: Salinidade, Temperatura, pH, KH/dKH, Ca, Mg, NO3, PO4, GH, Amônia e Nitrito com classificação automática (*Ideal*, *Atenção*, *Crítico*).
- **Calculadora Científica & Tabela de Prescrição Balling**: Cálculo preciso de dosagem em gramas ou mililitros para **KH** ($NaHCO_3$), **Cálcio** ($CaCl_2 \cdot 2H_2O$) e **Magnésio** ($MgCl_2 \cdot 6H_2O$ + $MgSO_4 \cdot 7H_2O$), com trava de elevação máxima diária, gravação no prontuário e exportação em **PDF** ou texto formatado para **WhatsApp**.

### 📑 3.7. Notas Fiscais de Fornecedores (`Invoices`)
- **Parser XML (NF-e) e PDF (DANFE)**: Extração automática de emitente, CNPJ, número, série, chave de acesso (44 dígitos), data, total e itens (NCM, quantidade, valor) via Apache PDFBox e DOM XML Parser.
- **Custódia Fiscal e Ambiental**: Armazenamento e download do documento original para auditorias fiscais e inspeções do IBAMA.

### 🎨 3.8. Gerador de Encarte Promocional (`/catalog`)
- Montagem de vitrine promocional a partir do estoque ativo, com cálculo automático de preço à vista (PIX) e parcelado, exportável em **JPEG** de alta resolução e **PDF**.

### 📊 3.9. Dashboard Gerencial & Diluição de Perdas
- **Indicadores Executivos**: Faturamento total, ticket médio, pedidos, itens vendidos, lucro bruto estimado e ranking de produtos mais vendidos por período.
- **Alertas de Estoque & Amortização de Perdas**: Monitoramento de itens abaixo do mínimo e calculadora de diluição de perdas biológicas (óbitos) no preço de produtos de alto giro.

### 📝 3.10. Demandas Internas (`/notes`), Configurações & RBAC
- **Central de Demandas**: Tickets internos entre equipe da loja e suporte/desenvolvimento (fotos faltando, sugestões, bugs) com fluxo *Pendente → Resolvido / Reaberto*.
- **Controle de Acesso (RBAC)**:
  - `ROLE_SUPER_ADMIN`: Desenvolvedor / Suporte Técnico (gestão de demandas do sistema, infraestrutura e suporte).
  - `ROLE_ADMIN`: Gestor da Loja (Dashboard, fornecedores, entradas de lote, encomendas, notas fiscais, perdas, configurações e equipe).
  - `ROLE_OPERATOR`: Operador de Caixa / Técnico (PDV, clientes, aquários, testes de água, Balling, reposição e catálogo).

---

## 💾 4. Arquitetura do Backend e Modelo de Dados

A API segue arquitetura em camadas com responsabilidades isoladas:

```text
Controller (REST / OpenAPI / Validação)
   ↓
Service (Regras de Negócio / @Transactional / @Cacheable)
   ↓
Repository (Spring Data JPA / Queries Customizadas)
   ↓
Database (PostgreSQL 17 / H2 nos testes)
```

- **Tratamento Global de Erros**: `GlobalExceptionHandler` (`@RestControllerAdvice`) padronizando respostas HTTP `400`, `401`, `403`, `404`, `409` e `500`.
- **Segurança JWT**: `JwtService` com validação estrita de chave Base64 ($\ge 256$ bits) e bloqueio contra uso de chaves de exemplo públicas.
- **Cache**: `CacheConfig` para otimizar consultas frequentes de configurações e catálogo.

```mermaid
erDiagram
    OPERATOR {
        bigint id PK
        string username UK
        string name
        string role
        boolean active
    }

    USER {
        bigint id PK
        string name
        string phone_number
        string portal_token UK
        boolean active
    }

    USER ||--o{ AQUARIUM : "possui"
    USER ||--o{ ORDER : "realiza"
    USER ||--o{ PRE_ORDER : "solicita"

    AQUARIUM ||--o{ WATER_PARAMETER_TEST : "possui"
    AQUARIUM ||--o{ AQUARIUM_NOTE : "possui"

    PRODUCT ||--o{ ORDER_ITEM : "contido em"
    PRODUCT ||--o{ STOCK_MOVEMENT : "gera"
    PRODUCT ||--o| PRODUCT_IMAGE : "possui"
    PRODUCT ||--o{ INBOUND_SHIPMENT_ITEM : "recebido em"

    ORDER ||--|{ ORDER_ITEM : "contem"

    SUPPLIER ||--o{ INBOUND_SHIPMENT : "envia"
    INBOUND_SHIPMENT ||--|{ INBOUND_SHIPMENT_ITEM : "contem"

    PRE_ORDER ||--|{ PRE_ORDER_ITEM : "contem"
    PRE_ORDER_ITEM ||--o| PRE_ORDER_ITEM_IMAGE : "possui"

    SUPPLIER_INVOICE {
        bigint id PK
        string access_key
        string supplier_cnpj
        date issue_date
        bytea file_data
    }

    STORE_SETTING {
        string setting_key PK
        text setting_value
    }
```

### ⚡ Índices de Performance Chave
- `uk_products_normalized_name_active`: Unicidade de nome normalizado apenas entre produtos ativos.
- `idx_products_barcode`: Leitura instantânea no PDV físico.
- `idx_users_portal_token`: Autenticação instantânea no Portal do Cliente.
- `idx_orders_status_created_at`: Agregação rápida de faturamento e listagem de pedidos.
- `idx_supplier_invoices_date` e `idx_supplier_invoices_access_key`: Consulta fiscal imediata.

---

## 📡 5. Matriz de Endpoints REST

| Rota Base | Métodos | Acesso Mínimo | Descrição |
| :--- | :--- | :--- | :--- |
| `/auth/login` | `POST` | Público | Autenticação de operadores e emissão de JWT |
| `/auth/me`, `/auth/me/password` | `GET`, `PATCH` | Autenticado | Dados do operador logado e troca da própria senha |
| `/client-portal/**` | `GET`, `POST` | Público (Token/Telefone) | Portal do Cliente: login por telefone, aquários, testes, notas, catálogo e pré-pedidos |
| `/products`, `/products/search`, `/products/barcode/*` | `GET` | Autenticado | Catálogo paginado, busca sem acento e consulta por código de barras |
| `/products/generate-barcode` | `GET` | Autenticado | Geração de código de barras válido para etiqueta |
| `/products`, `/products/*`, `/products/*/reactivate` | `POST`, `PUT`, `DELETE`, `PATCH` | `ADMIN` | Cadastro, edição, desativação e reativação de produtos |
| `/products/stock-entry` | `POST` | `ADMIN` / `OPERATOR` | Reposição manual de estoque |
| `/products/stock-loss` | `GET`, `POST` | `ADMIN` | Registro e histórico de perdas biológicas/avarias |
| `/products/*/image` | `GET` (Público), `POST`, `DELETE` | Autenticado (escrita) | Exibição, upload e remoção de imagens de produtos |
| `/users/**` | `GET`, `POST`, `PUT`, `DELETE`, `PATCH` | `ADMIN` / `OPERATOR`* | Gestão de clientes (*desativar/reativar exige `ADMIN`) |
| `/aquariums/**` | `GET`, `POST`, `PUT`, `DELETE` | `ADMIN` / `OPERATOR`* | Aquários, testes químicos e diário técnico (*excluir aquário exige `ADMIN`) |
| `/orders/**` | `GET`, `POST`, `PATCH` | `ADMIN` / `OPERATOR`* | Vendas no PDV, quitação e cancelamento (*estorno de pago exige `ADMIN`) |
| `/suppliers/**` | `GET`, `POST`, `PUT`, `DELETE`, `PATCH` | `ADMIN` | Cadastro e gestão de fornecedores |
| `/inbound-shipments/**` | `GET`, `POST`, `PUT`, `DELETE` | `ADMIN` | Lotes de entrada de mercadorias e conclusão em estoque |
| `/pre-orders/**` | `GET`, `POST`, `PUT`, `PATCH`, `DELETE` | `ADMIN` | Pré-pedidos, conversão em pedido, cancelamento e fotos de itens |
| `/supplier-invoices/**` | `GET`, `POST`, `DELETE` | `ADMIN` | Parsing de XML/DANFE, custódia e download de notas fiscais |
| `/dashboard/**` | `GET` | `ADMIN` | KPIs financeiros, margem bruta e ranking de vendas |
| `/settings/**` | `GET` (Autenticado), `PUT` (`ADMIN`) | Misto | Descontos, limites de estoque, faixas de água e receitas Balling |
| `/operators/**` | `GET`, `POST`, `PUT`, `PATCH`, `DELETE` | `ADMIN` / `SUPER_ADMIN` | Gestão de operadores e redefinição administrativa de senhas |
| `/system-notes/**` | `GET`, `POST` (Autenticado), `PATCH`/`DELETE` (`SUPER_ADMIN`) | Misto | Demandas internas e resolução pelo suporte |

---

## 🧭 6. Rotas e Destaques do Frontend

| Rota | Página | Acesso | Descrição |
| :--- | :--- | :--- | :--- |
| `/login` | `Login` | Público | Autenticação de operadores |
| `/meu-aquario` | `MyAquarium` | Público (Token/Telefone) | Portal do Cliente (PWA) — aquários, testes, notas, catálogo e pré-pedidos |
| `/` | `Home` | `ADMIN` / `OPERATOR` | Balcão rápido com busca sem acento e leitura de código de barras |
| `/orders` | `Orders` | `ADMIN` / `OPERATOR` | PDV completo, carrinho, pagamento, preço manual e histórico |
| `/products` | `Products` | Autenticado | Catálogo, reposição, perdas, fotos e impressão de etiquetas |
| `/customers` & `/customers/:id` | `Customers` / `CustomerDetail` | `ADMIN` / `OPERATOR` | CRM, histórico de compras, aquários, testes de água e Calculadora Balling |
| `/catalog` | `Catalog` | Autenticado | Gerador de encartes promocionais (JPEG/PDF) |
| `/notes` | `Notes` | Autenticado | Central de demandas e avisos internos |
| `/pre-orders` | `PreOrders` | `ADMIN` | Gestão de pré-pedidos e encomendas |
| `/shipments` | `InboundShipments` | `ADMIN` | Conferência e entrada de lotes de mercadorias |
| `/suppliers` | `Suppliers` | `ADMIN` | Cadastro e gestão de fornecedores |
| `/invoices` | `Invoices` | `ADMIN` | Leitura e custódia de notas fiscais (XML/PDF) |
| `/dashboard` | `Dashboard` | `ADMIN` | KPIs, alertas de estoque e diluição de perdas |
| `/settings` | `Settings` | `ADMIN` | Parâmetros globais, Balling, faixas de água e equipe |

---

## 📂 7. Estrutura do Repositório

```text
store-management/
├── .env.example                     # Modelo de variáveis de ambiente
├── docker-compose.yml               # Orquestração PostgreSQL + Backend + Frontend/Nginx
├── docker-seed.ps1 / .sh            # Scripts para popular o banco no Docker
├── CATALOG_TAXONOMY_RULES.md        # Regras de taxonomia biológica e nomenclatura
├── TUNNEL_GUIDE.md                  # Guia de acesso remoto via Cloudflare Tunnel / Ngrok
│
├── backend/
│   └── store-management-api/        # API REST Spring Boot 4 (Java 21)
│       ├── Dockerfile               # Build multi-stage Maven + Eclipse Temurin
│       ├── pom.xml                  # Dependências Maven
│       └── src/
│           ├── main/java/...        # config, controller, dto, exception, model, repository, security, service
│           ├── main/resources/      # application.properties.example
│           └── test/java/...        # Testes unitários com JUnit 5, Mockito e H2
│
├── frontend/
│   └── store-management-web/        # SPA & PWA React 19 (TypeScript + Vite 8 + Tailwind v4)
│       ├── Dockerfile               # Build Node.js + Nginx Alpine
│       ├── nginx.conf               # Proxy Reverso (/api, imagens, PWA, headers de segurança)
│       ├── public/                  # manifest.webmanifest, sw.js, ícones PWA e logos
│       └── src/
│           ├── components/          # aquarium, auth, common (BarcodeSvg), layout, orders, settings
│           ├── contexts/            # AuthContext, ToastContext
│           ├── pages/               # Catalog, ClientPortal, Customers, Dashboard, Home, InboundShipments, Invoices, Login, Notes, Orders, PreOrders, Products, Settings, Suppliers
│           ├── services/            # Clientes HTTP Axios e serviços de domínio (Balling, regras de água)
│           ├── types/               # Interfaces e enums TypeScript
│           └── utils/               # searchUtils, documentUtils, phoneUtils, imageCompressor, animalImages
│
├── docker/
│   └── initdb/                      # Scripts SQL de inicialização e evolução do schema
│       ├── 01-init.sql
│       ├── 02-inbound-shipments.sql
│       ├── 03-order-manual-price.sql
│       └── 04-pre-orders.sql
│
└── installer/
    └── windows/                     # Empacotador standalone Windows (Inno Setup + Nginx + Backups)
        ├── bamba-aqua.iss
        ├── build-release.ps1
        └── templates/               # Scripts de inicialização, parada, backup automático e nginx-local.conf
```

---

## 🚀 8. Como Executar o Projeto

### 🐳 Opção A — Via Docker Compose (Recomendado)

**Pré-requisitos:** [Docker Desktop](https://www.docker.com/products/docker-desktop/) e [Git](https://git-scm.com/).

1. **Clone o repositório:**
   ```bash
   git clone https://github.com/Hyvalker/store-management-api.git
   cd store-management-api
   ```

2. **Configure as variáveis de ambiente:**
   ```bash
   cp .env.example .env
   ```
   *(No Windows PowerShell: `Copy-Item .env.example .env`)*

   > [!IMPORTANT]
   > Defina valores seguros no `.env` para `DB_PASSWORD`, `JWT_SECRET` (Base64 com no mínimo 256 bits) e as senhas iniciais `INITIAL_SUPER_ADMIN_PASSWORD`, `INITIAL_ADMIN_PASSWORD` e `INITIAL_OPERATOR_PASSWORD`.

3. **Suba todos os serviços:**
   ```bash
   docker compose up -d --build
   ```

4. **Acesse o sistema:**
   - **Aplicação Web (Frontend + Proxy Nginx):** [http://localhost](http://localhost)
   - **Portal do Cliente (PWA):** [http://localhost/meu-aquario](http://localhost/meu-aquario)
   - **Swagger / OpenAPI** *(quando habilitado via `SPRINGDOC_ENABLED=true`)*: [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html)

#### Carga de Dados de Demonstração (Seed)
Os scripts em `docker/initdb/` são executados automaticamente na primeira subida do banco. Para recarregar os dados de demonstração:
```powershell
# Windows (PowerShell)
./docker-seed.ps1
```
```bash
# Linux / macOS
chmod +x docker-seed.sh && ./docker-seed.sh
```

---

### 💻 Opção B — Desenvolvimento Local (Sem Docker)

#### Backend (Java 21 + PostgreSQL local)
1. Copie `backend/store-management-api/src/main/resources/application.properties.example` para `application.properties` e preencha suas credenciais.
2. Execute:
   ```bash
   cd backend/store-management-api
   ./mvnw spring-boot:run
   ```

#### Frontend (Node.js 20+)
```bash
cd frontend/store-management-web
npm install
npm run dev
```
Acesse em [http://localhost:5173](http://localhost:5173).

---

### 🖥️ Opção C — Instalador Standalone para Windows

A pasta [`installer/windows/`](./installer/windows/) contém os scripts de empacotamento (`build-release.ps1` + Inno Setup `bamba-aqua.iss`) para gerar um instalador Windows completo para operação local em balcão, incluindo inicialização simplificada, Nginx local e rotina de backup automático periódico.

### 🌐 Acesso Remoto via Túnel Seguro

Para demonstrações remotas ou acesso via celular diretamente pela porta 80 (sem problemas de CORS):
```bash
cloudflared tunnel --url http://localhost:80
```
Consulte o guia completo em [`TUNNEL_GUIDE.md`](./TUNNEL_GUIDE.md).

---

## 🧪 9. Testes Automatizados

A suíte de testes do backend utiliza **JUnit 5**, **Mockito** e banco em memória **H2 Database** isolado (sem dependência de PostgreSQL externo), cobrindo autenticação, operadores, pedidos/PDV, clientes, fornecedores, lotes de entrada, pré-pedidos, notas fiscais e classificação taxonômica:

```bash
cd backend/store-management-api
./mvnw test
```

---

## 👨‍💻 10. Autoria

Desenvolvido por **Hyvalker Allan Correia do Amaral** para **Bamba Aqua**.  
Todos os direitos reservados.
