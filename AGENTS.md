# AGENTS.md — RotaClara (Agente Financeiro com MCP)

SPA de demonstração em **React 19 + Vite 6 + TypeScript 5.7 (strict) + Tailwind v4 + Vitest 3**.
Não há backend nem MCP em tempo de execução: a "Etapa 1" usa um dataset estático (`src/data/sandboxDataset.ts`) que reproduz o ensaio da Plaid Sandbox. A especificação de produto está em `docs/materiais/*.pdf` (guia + slides), `docs/openspec.md` e `docs/DESIGN.md`. A resposta e a UI são em **pt-BR**.

## Comandos

```bash
npm install
npm run dev      # Vite dev server
npm test         # vitest run (9 testes, ~1s)
npm run build    # tsc -b && vite build (único typecheck do projeto)
npm run preview
```

- Não há script de lint/formatação nem testes de componente/E2E.
- `tsconfig.json` é strict com `noUnusedLocals`/`noUnusedParameters`: rode `npm run build` antes de concluir qualquer mudança.
- CI (`.github/workflows/deploy-pages.yml`) roda `npm test` e `npm run build` em push para `main` e publica `dist/` no GitHub Pages. `vite.config.ts` usa `base: './'`; `vercel.json` faz rewrite SPA.

## Arquitetura (o que não é óbvio pelos nomes)

- `src/main.tsx` → `src/App.tsx` (estado de sessões em `localStorage` `rotaclara_sessions_v1`, tema `rotaclara_theme`, moeda de exibição, drawer mobile).
- `src/engine/financialEngine.ts`: função pura `processUserQuery(rawQuery, dataset)` que decide a resposta por uma **cadeia ordenada de ifs/regex**. A ordem importa:
  bloqueio de escrita → explicação cartão/dívida → simulador de viagem → listar contas → saldos → 5 recentes → Uber → resumo/padrões → filtros (categoria/período/conta) → conversão de moeda → fallback `scope_guard`.
  Ao adicionar intenção nova, insira o branch antes dos genéricos (ex.: `/viag/` e `/transa/`) para não ser capturado por eles.
- `src/services/financialDataService.ts`: interface `FinancialDataProvider`. `LocalSandboxProvider` é o default. `PlaidBackendProvider` chama `GET /api/plaid/summary` (esquema `FinancialDataset`) mas **não existe backend no repo**; o `App` engole erro do provider e mantém o dataset local.
- `src/types/finance.ts`: contrato de dados (`Account`, `Transaction`, `TraceabilityInfo`, `ChatAttachment`, etc.). `TraceabilityInfo` é o contrato "Agent Harness" exibido no `MessageBubble`.
- `src/utils/formatters.ts`: `roundCents`, `formatUSD`, `formatCurrency` e taxas fixas declaradas em `CURRENCY_CONFIG` (BRL 5,5 · EUR 0,92 · GBP 0,79).
- Componentes: `Sidebar` (roteiros, filtros, histórico), `ChatHeader` (moeda, tema, modal MCP), `MessageBubble` (tabelas, gráfico de barras, rastreabilidade), `ArchitectureModal`.

## Regras de domínio que os testes protegem

Dataset fixo: **14 contas**, **48 transações confirmadas / 0 pendentes**, período `2026-06-28` a `2026-09-25`. Totais exatos: saídas `US$ 33.448,38`, entradas `US$ 1.512,66`, dinheiro imediato (Checking+Saving) `US$ 300,00`, investimentos `US$ 23.952,74`, dívida em cartões `US$ 5.430,00`, dívida em empréstimos `US$ 158.275,89`, limite disponível `US$ 52.627,50`.

- **Somente leitura**: nunca implementar pagamento/transferência/Pix/contratação de crédito; pedidos assim devem cair em `write_operation_guard` com `status: 'warning'` e `recoveryHint`.
- **Convenção Plaid**: `amount > 0` = saída, `amount < 0` = entrada.
- **Cartão/empréstimo**: `currentBalance` é dívida; `availableBalance` é limite de crédito restante, nunca dinheiro. Nunca somar as 14 contas como patrimônio.
- `null` vira `"Não informado"`. Preservar `USD`; conversão só com taxa fixa declarada.
- Toda resposta de `processUserQuery` deve devolver `traceability` completo (`toolName`, `status`, `summary`, `endpoints`, `period`, `recordsAnalyzed`, `dataOrigin`; `recoveryHint` quando `status !== 'success'`).
- Fora do recorte → `scope_guard` sem estimar números.

## Armadilhas conhecidas

- O texto do resumo de padrões (`financialEngine.ts`, branch 8) tem números **hardcoded** (`US$ 20.550,00`, `US$ 1.548,99`, `US$ 35,19`) e vários helpers também. Se alterar `sandboxDataset.ts`, atualize esses textos e os testes; a fonte de verdade dos totais é o engine, não prosa.
- `extractTripCost` usa o **primeiro número** da frase: `"Simular viagem para Lisboa em 7 dias (US$ 1.500,00)"` vira orçamento de `US$ 7,00`. Centralize/corrija antes de expandir o simulador.
- `CATEGORY_KEYWORDS` e `detectAccountFilter` são regex pt-BR/en acoplados aos nomes/labels do dataset; ao renomear conta ou categoria, procure ali.
- O selo `Demonstração · Dados fictícios` fica `hidden md:inline-flex` no header (some no mobile); o rodapé da sidebar e a saudação mantêm o aviso.
- `README.md` cita `docs/screenshots/`, que ainda não existe no repo.

## Segurança

- Nunca commitar `PLAID_CLIENT_ID`, `PLAID_SECRET`, `PLAID_ACCESS_TOKEN` nem variáveis `VITE_*` com segredos. `.env*` está no `.gitignore`. Na Etapa 2, segredos ficam só no servidor.
- Conteúdo do piloto de prompts/regras anti-alucinação: `docs/skills/agente-financeiro-mcp/SKILL.md`.
