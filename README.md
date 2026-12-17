# RotaClara · Agente Financeiro com MCP (Viagens)

Web app em formato de chat que leva a inteligência financeira até **onde o cliente já está**: o atendimento de uma **agência de viagens (`RotaClara`)**. Antes de fechar um roteiro, o cliente consulta seus saldos, dívidas, limites, transações e padrões de gasto em linguagem simples, sem precisar sair da jornada da viagem.

> **Aviso importante:** Esta aplicação é uma demonstração educacional com **dados fictícios da Plaid Sandbox**. Nenhuma chave, token ou credencial bancária é armazenada ou exposta no navegador.

---

## 1. Onde o cliente já está e o que o assistente responde

Em vez de criar mais um aplicativo de banco isolado, o assistente **Clara (`RotaClara`)** atua dentro da jornada de planejamento de viagem (por exemplo, um roteiro *Lisboa · 7 dias · Estimativa US$ 1.500,00*).

Ali mesmo, em modo **somente leitura**, a Clara responde:
- **Contas e saldos:** lista as 14 contas fictícias preservando a moeda original (`USD`) e separando **dinheiro disponível**, **investimentos**, **dívidas** e **limites de crédito**;
- **Transações recentes:** exibe as 5 movimentações mais recentes com data, descrição, conta, categoria, valor e situação (`Confirmada` / `Pendente`);
- **Padrões de gasto:** resume as 48 transações confirmadas do período (`28/06/2026` a `25/09/2026`) e explica os três padrões observados nos dados;
- **Filtros avançados (melhoria evolutiva):** responde perguntas por **categoria**, **período/mês** e **conta** com tabelas e gráficos de barras interativos;
- **Simulação de orçamento de viagem:** compara o custo do roteiro com o dinheiro disponível imediato (`Checking + Saving`) e alerta sobre dívidas existentes em cartão, sem incentivar endividamento;
- **Bloqueio de escrita:** recusa pagamentos, transferências ou contratação de crédito.

### De onde vem cada dado?
| Fonte | Papel na arquitetura | Acesso a dados bancários? |
| :--- | :--- | :--- |
| **Pluggy Docs MCP** (`https://mcp.pluggy.ai/mcp`) | Explica conceitos do Open Finance brasileiro (`Item`, `Conta`, `Transação`) e endpoints (`GET /v2/transactions` com paginação por cursor). | Não — apenas documentação. |
| **Plaid Sandbox MCP + API** (`https://sandbox.plaid.com`) | Laboratório bancário que gera um `Item` de teste e entrega 14 contas e 48 transações fictícias via `POST /accounts/get` e `POST /transactions/get`. | Sim — dados fictícios de Sandbox. |
| **Etapa 1 no Web App (`LocalSandboxProvider`)** | Reproduz com fidelidade os registros capturados no ensaio da Plaid Sandbox para demonstração pública segura, sem expor chaves no frontend. | Sim — base local demonstrativa. |

---

## 2. O caminho de uma resposta: da pergunta até o endpoint

Exemplo real: **"Qual é o meu saldo?"**

```text
1. Pergunta do usuário ("Qual é o meu saldo?")
   │
2. Interpretação de intenção + chamada de leitura
   ├─ Contexto brasileiro (Pluggy): GET /accounts?itemId=...
   └─ Laboratório Sandbox (Plaid): POST /accounts/get
   │
3. Processamento determinístico em código (src/engine/financialEngine.ts)
   ├─ Depósitos disponíveis: Checking (US$ 100,00) + Saving (US$ 200,00) + Money Market + Cash Mgmt + HSA
   ├─ Investimentos: IRA + 401k
   ├─ Dívidas: Cartões (Credit Card + Business Credit Card) + Empréstimos (Student, Mortgage, Auto, HELOC)
   └─ Limites informados: Business Credit Card (US$ 4.980,00) + HELOC (US$ 47.647,50)
   │
4. Resposta explicada em linguagem simples + card de rastreabilidade
```

### Por que o saldo de um cartão aparece como dívida?
Na API da Plaid, o campo `current` de contas do tipo `credit` (cartão) ou `loan` (empréstimo) representa o **saldo devedor atual**, e não dinheiro guardado. Já o campo `available` (quando informado) indica o **limite de crédito restante**, nunca saldo próprio. Por isso, a interface nunca soma as 14 contas em um único "patrimônio".

### Por que na Plaid valor positivo é saída?
Na convenção de transações da Plaid (`/transactions/get`), **valores positivos representam saídas** da conta (compras, pagamentos, transferências enviadas) e **valores negativos representam entradas** (créditos, reembolsos, depósitos).

---

## 3. Como configurar os servidores MCP (Pluggy e Plaid)

O passo a passo completo para **Windows (PowerShell)** está em [`docs/mcp-setup-windows.md`](./docs/mcp-setup-windows.md). Resumo:

1. **Pluggy Docs MCP (Streamable HTTP, sem chave):**
   - URL: `https://mcp.pluggy.ai/mcp`
   - Confira com `/mcp` e teste com os prompts P01–P04 (grupo `Transaction` no singular).
2. **Plaid Sandbox MCP (STDIO local via `uvx`):**
   - Obtenha `PLAID_CLIENT_ID` e `PLAID_SECRET` (Sandbox) em `https://dashboard.plaid.com/` → **Developers > Keys**.
   - Instale o `uv` e aponte `command` para o caminho absoluto do `uvx` (`uvx.exe` no Windows) com argumento `mcp-server-plaid` e as duas variáveis de ambiente.
   - Crie o Item de Sandbox (P06) e consulte contas e transações paginadas de 90 dias (P07).

> **Nota:** A Plaid é usada apenas como laboratório de dados fictícios; ela não representa o Open Finance brasileiro, que em produção exige consentimento explícito, escopo definido e controles de segurança específicos.

---

## 4. Construção do Web App sem Lovable + Especificação OpenSpec

Em vez de gerar o app no Lovable, este projeto implementa diretamente a especificação **OpenSpec (SDD)** adaptada das páginas 25 a 28 do guia ([`docs/openspec.md`](./docs/openspec.md)) usando **React + Vite + TypeScript + Tailwind CSS**, permitindo:
- Versionamento completo e testes unitários automatizados (`Vitest`) para garantir que nenhum cálculo financeiro diverge dos registros;
- Publicação gratuita e direta via **GitHub Pages** (workflow pronto em `.github/workflows/deploy-pages.yml`) ou **Vercel** (`vercel.json`);
- Camada de serviço desacoplada (`src/services/financialDataService.ts`) pronta para evoluir da Etapa 1 (dados locais fictícios) para a Etapa 2 (backend próprio com chaves apenas no servidor).

### Melhorias evolutivas implementadas
Além das consultas básicas do guia, o app inclui:
1. **Perguntas e filtros avançados por categoria, período/mês e conta** (na barra lateral e por linguagem natural no chat), com **gráficos de barras horizontais** e distribuição percentual;
2. **Conversão declarada de moedas (`USD` → `BRL`, `EUR`, `GBP`)**: seletor no cabeçalho que preserva sempre o valor original em `USD` e exibe a equivalência com taxa fixa declarada (`1 USD = R$ 5,50`, `€ 0,92`, `£ 0,79`), sem simular cotação em tempo real;
3. **Simulador de orçamento de viagem somente leitura**, alinhado ao contexto da agência `RotaClara`;
4. **Skill reutilizável de agente (`agente-financeiro-mcp`)** em [`docs/skills/agente-financeiro-mcp/SKILL.md`](./docs/skills/agente-financeiro-mcp/SKILL.md), documentando o passo a passo de configuração MCP, o prompt anti-alucinação e o contrato de observação (`Agent Harness`).

---

## 5. Evidências do Ensaio e Prints

### Resumo das tabelas validadas nos testes automatizados
- **14 contas** em `USD` (campos nulos exibidos como `Não informado`);
- **48 transações confirmadas / 0 pendentes** (`28/06/2026` a `25/09/2026`):
  - **Saídas confirmadas:** `US$ 33.448,38` (42 registros)
  - **Entradas confirmadas:** `US$ 1.512,66` (6 registros)
- **Três padrões observados:**
  1. `TRANSFER_OUT`: 6 registros = `US$ 20.550,00` (movimentação entre contas, não consumo automático);
  2. `FOOD_AND_DRINK`: 9 registros = `US$ 1.548,99`;
  3. `Uber`: 6 registros = `US$ 35,19` dentro de Transporte.

> **Espaço para evidências visuais:** antes de enviar o repositório no portfólio, adicione nesta pasta (`docs/screenshots/`) os prints das tabelas geradas pela sua IA e da conversa funcionando no app publicado (sem expor nenhuma chave, token ou senha).

---

## 6. Como executar localmente e publicar

### Pré-requisitos
- Node.js 20+ e npm

### Comandos
```bash
# Instalar dependências
npm install

# Rodar em desenvolvimento
npm run dev

# Executar testes unitários (valida todas as somas e regras)
npm test

# Gerar build de produção (pasta dist/)
npm run build
```

### Publicação gratuita
- **GitHub Pages:** envie o projeto para a branch `main` de um repositório público e ative **Settings > Pages > Source: GitHub Actions**. O workflow [`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml) fará o build, rodará os testes e publicará automaticamente.
- **Vercel / Netlify:** importe o repositório; o comando de build é `npm run build` e o diretório de saída é `dist`.

- **Endereço do app publicado:** *(preencher após o deploy, ex.: `https://seu-usuario.github.io/agente-financeiro-mcp/`)*
- **Materiais de apoio originais:** [`docs/materiais/`](./docs/materiais/) (`Gui_como _fazer.pdf` e `slides_como_fazer.pdf`).

---

## 7. Checklist antes de submeter

- [x] O app avisa permanentemente que os dados são fictícios (`Demonstração · Dados fictícios`).
- [x] Nenhuma chave, token (`PLAID_CLIENT_ID`, `PLAID_SECRET`, `access_token`) ou senha foi versionada.
- [x] Todos os arquivos e pastas citados neste `README.md` existem e possuem conteúdo validado.
- [ ] App publicado e link do repositório público (em minúsculas e sem acento) conferidos antes do envio.

---

**Autoria:** Pedro Zeferino da Silva - 2026
