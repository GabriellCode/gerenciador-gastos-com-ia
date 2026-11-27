# FinAI — Gerenciador de Gastos com IA

Aplicação full-stack de gestão financeira pessoal com **Java 22 + Spring Boot 3.4 + Javelit embarcado + Google Gemini + React 19 + TypeScript + Recharts**.

## Arquitetura

- **Backend (`backend/`)**:
  - **Java 22 & Spring Boot 3.4** com API REST completa (`/api/transactions`, `/api/analytics`, `/api/budgets`, `/api/ai`, `/api/system/status`).
  - **Javelit (`io.javelit:javelit`)** embarcado diretamente no Spring Boot, compartilhando o mesmo banco H2 e os mesmos serviços analíticos e de IA — com gráficos interativos **Apache ECharts** em Java, simulador reativo de economia e chat Gemini.
  - **Google Gemini AI** para consultoria financeira personalizada sobre os seus gastos reais, diagnóstico executivo e **Entrada Inteligente em Linguagem Natural** (ex.: `"Almoço executivo 62,50 no pix"`).
  - **H2 Database** persistente em arquivo (`backend/data/`) iniciando **100% zerado** para que apenas seus próprios lançamentos e orçamentos sejam registrados.
- **Endereços Locais Modulares (Portas Dinâmicas)**:
  - A cada inicialização, **Spring Boot**, **Javelit Studio** e **Vite React** alocam automaticamente portas livres diferentes (sem conflito de portas fixas).
  - O backend registra seus endereços ativos em `.finai-runtime.json` (ignorado pelo Git) e o proxy do Vite lê esse arquivo dinamicamente a cada requisição `/api`.
  - Caso queira fixar portas manualmente, basta definir as variáveis de ambiente `FINAI_BACKEND_PORT`, `FINAI_JAVELIT_PORT` e `VITE_PORT`.
- **Frontend (`frontend/`)**:
  - **React 19 + TypeScript + Vite + Tailwind CSS v4 + Framer Motion**.
  - **Gráficos Interativos (Recharts)**: Fluxo de Caixa Mensal (Barras/Área + Saldo Líquido), Donut clicável de Categorias com filtro cruzado, Ritmo Diário de Gastos com linha de média, e Curva de Projeção de Despesas por IA.
  - **Views completas**: Dashboard, Transações (com busca, filtros, CRUD e exportação CSV), Orçamentos + Simulador de Economia, Consultor IA (chat Gemini) e **Javelit Studio** integrado.

## Como Executar

### 1. Configurar a API Key do Google Gemini

Copie `.env.example` e crie o arquivo local (ignorado pelo Git):

`backend/src/main/resources/application-local.properties`:
```properties
finai.ai.gemini-api-key=SUA_CHAVE_GEMINI
finai.ai.gemini-model=gemini-2.5-flash
```
*(Ou defina a variável de ambiente `GEMINI_API_KEY`.)*

### 2. Iniciar tudo com 1 clique (Windows)

Dê duplo clique em **`start-finai.bat`** (ou execute via PowerShell):

```bat
start-finai.bat
```

Ou via PowerShell:
```powershell
powershell -ExecutionPolicy Bypass -File .\start-finai.ps1
```

Ou manualmente em dois terminais:
```bash
# Terminal 1 — Backend Spring Boot + Javelit (portas dinâmicas)
cd backend
mvn spring-boot:run

# Terminal 2 — Frontend React + Vite (porta dinâmica + proxy automático via .finai-runtime.json)
cd frontend
npm install
npm run dev
```
