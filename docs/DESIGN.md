# DESIGN.md — RotaClara (Wise Design System + Agent Harness)

Sistema visual e arquitetural aplicado à interface da **RotaClara**, baseado na especificação **Wise** (`awesome-design-md`) e nos contratos de observação de **Agent Harness Construction**.

---

## 1. Visual Theme & Atmosphere

- **Linguagem:** Fintech multimoeda + agência de viagens ("dinheiro sem fronteiras").
- **Tema Claro (padrão / alternável):** Canvas limpo em `#ffffff` / `#f7f9f6`, texto `#0e0f0c`, acento verde-lima `#9fe870` com texto `#163300`.
- **Tema Escuro (Dark Mode):** Ativado pelo botão no cabeçalho (`Moon` / `Sun`) com persistência em `localStorage` (`rotaclara_theme`). Superfícies em `#0e0f0c`, `#141713` e `#181c17`, preservando o contraste de `#9fe870` sobre `#163300` ou superfícies escuras.

---

## 2. Paleta de Cores Exata

| Papel | Light Mode | Dark Mode |
| :--- | :--- | :--- |
| **Near Black / Texto Principal** | `#0e0f0c` | `#f4f7f2` |
| **Wise Green (CTA Primário)** | `#9fe870` | `#9fe870` |
| **Dark Green (Texto em CTA / Card)** | `#163300` | `#163300` |
| **Light Mint (Badges / Positivo)** | `#e2f6d5` | `#9fe870` (12%–20%) |
| **Pastel Green (Hover)** | `#cdffad` | `#cdffad` |
| **Light Surface (Cabeçalhos / Fundos)** | `#e8ebe6` | `#212720` |
| **Positive Green** | `#054d28` | `#9fe870` |
| **Danger Red (Dívidas / Erros)** | `#d03238` | `#ff7b80` |
| **Warning Yellow** | `#ffd11a` | `#ffd11a` |
| **Warm Dark / Gray** | `#454745` / `#868685` | `#a6aca3` / `#868685` |

---

## 3. Tipografia, Bordas e Profundidade

- **Fonte:** `Inter` (`400`, `500`, `600`, `700`, `900`) com `font-feature-settings: "calt" 1` habilitado globalmente e `.tabular-nums` para valores monetários e datas.
- **Raios:** `9999px` (`rounded-full`) para todos os botões, badges e seletores; `20px`–`30px` para cards, tabelas, bolhas de chat e modal.
- **Ring Shadows:** Sem drop shadows tradicionais — elevação sutil via `0 0 0 1px rgba(14, 15, 12, 0.12)` (no modo claro) e `0 0 0 1px rgba(255, 255, 255, 0.12)` (no modo escuro).
- **Microinterações:** Botões pill com `hover:scale-105` e `active:scale-95`.

---

## 4. Contrato Agent Harness (`Observation Design`)

Toda resposta da assistente inclui o painel colapsável **Agent Harness · Observação & MCP** com:
- `toolName`: identificador explícito e estável da ferramenta (`plaid_get_accounts`, `plaid_get_transactions`, `plaid_summarize_patterns`, `travel_budget_simulator`, `currency_reference_converter`, `write_operation_guard`, `scope_guard`);
- `status`: `'success' | 'warning' | 'error'`;
- `summary`: resumo determinístico em uma linha;
- `recoveryHint`: instrução de recuperação segura e condição de parada quando `status !== 'success'`.
