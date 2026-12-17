# Especificação OpenSpec (SDD) — RotaClara Assistente Financeiro

> Baseada nas páginas 25 a 28 do guia prático **MCP sem complicação**, adaptada para o cenário **Agência de Viagens (RotaClara)** e implementada diretamente em **React + Vite + TypeScript** (sem dependência do Lovable).

---

## 1. Objetivo e Contexto

- **Aplicação:** `RotaClara` (`Assistente: Clara`)
- **Onde o cliente já está:** dentro do atendimento da agência de viagens, no momento de avaliar o orçamento antes de fechar um roteiro (ex.: *Lisboa · 7 dias · Estimativa US$ 1.500,00*).
- **Papel das fontes:**
  - **Pluggy Docs MCP:** fonte de documentação e referência da API brasileira (`Item`, `Conta`, `Transação`, `GET /v2/transactions` com paginação por cursor).
  - **Plaid Sandbox MCP + API:** laboratório bancário com dados fictícios (14 contas e 48 transações confirmadas entre `28/06/2026` e `25/09/2026`).
- **Identidade visual:** estilo acolhedor e limpo com verde profundo (`#0F3D2E`), branco (`#FFFFFF`) e cinza claro (`#F4F7F5`), monograma `RC`, layout responsivo para desktop e celular, foco em conversa (não landing page) e indicação permanente **`Demonstração · Dados fictícios`**.

---

## 2. Funcionalidades e Regras de Negócio

### Funcionalidades obrigatórias (somente leitura)
1. Listar contas, tipos e moedas (14 contas).
2. Mostrar saldo atual e disponível por conta, exibindo campos ausentes (`null`) como `"Não informado"`.
3. Separar claramente **dinheiro disponível**, **investimentos**, **dívidas** (cartões e empréstimos) e **limites de crédito**.
4. Filtrar transações por **categoria**, **período** e **conta**, com tabelas e gráficos.
5. Mostrar as **cinco transações mais recentes** do conjunto.
6. Resumir movimentações por categoria e explicar os **três padrões** fundamentados nos dados.
7. Simular o impacto de um orçamento de viagem sem incentivar endividamento.
8. Iniciar nova conversa e consultar histórico local.

### Restrições estritas
- **Nenhuma operação de escrita:** bloquear pagamentos, transferências, Pix, compras ou contratação de crédito.
- **Moeda original preservada:** exibir em `USD` com formatação brasileira (`US$ 110,00`). Não converter para reais sem conversão declarada.
- **Convenção de sinais da Plaid:** valor positivo = saída; valor negativo = entrada.
- **Sem alucinação:** responder apenas com base nos dados disponíveis; perguntas fora do escopo recebem explicação honesta da limitação e sugestões válidas.

---

## 3. Arquitetura em Duas Etapas

### Etapa 1 — Frontend Demonstrável (Implementada)
- Interface completa em React + TypeScript com `LocalSandboxProvider` (`src/services/financialDataService.ts`).
- Cálculos executados de forma determinística no motor (`src/engine/financialEngine.ts`), sem credenciais no navegador.
- Indicação explícita de **`Modo local demonstrativo`** na barra lateral e na rastreabilidade das respostas.

### Etapa 2 — Backend Seguro (Preparada via `PlaidBackendProvider`)
- Fluxo alvo: `Usuário pergunta → Backend interpreta intenção → Consulta Plaid Sandbox (POST /accounts/get e POST /transactions/get) → Código calcula totais → Assistente explica → Frontend apresenta`.
- Segredos previstos **exclusivamente no servidor**:
  - `PLAID_CLIENT_ID`
  - `PLAID_SECRET`
  - `PLAID_ACCESS_TOKEN`
- Nunca armazenar segredos em variáveis públicas (`VITE_*`), `localStorage` ou mensagens de chat.

---

## 4. Critérios de Aceite

- [x] Marca `RotaClara` e chat como foco principal.
- [x] Desktop e celular utilizáveis (layout responsivo + drawer lateral).
- [x] Envio por botão e `Enter` funcionando (`Shift+Enter` quebra linha); mensagens vazias impedidas.
- [x] Sugestões clicáveis enviam pedidos reais.
- [x] Contas, saldos, dívidas, limites e transações apresentados com clareza.
- [x] Totais exatos calculados em código (`US$ 33.448,38` em saídas e `US$ 1.512,66` em entradas).
- [x] Perguntas sem suporte tratadas sem inventar números.
- [x] Nova conversa e histórico funcionando.
- [x] Modo local claramente diferenciado de integração ativa.
- [x] Nenhuma credencial exposta ao navegador e nenhuma operação bancária de escrita.
