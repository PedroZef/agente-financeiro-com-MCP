---
name: agente-financeiro-mcp
description: Configura, valida e consulta servidores MCP financeiros (Pluggy Docs + Plaid Sandbox) com garantias anti-alucinação, contrato Agent Harness e proteção de segredos. Usar ao conectar MCPs bancários, extrair saldos/transações ou auditar respostas financeiras.
---

# Agente Financeiro com MCP (Pluggy + Plaid Sandbox)

Skill reutilizável para configurar servidores MCP financeiros (Windows e macOS), consultar dados de Sandbox com cálculo determinístico em código e gerar respostas rastreáveis sem alucinações.

---

## Pré-condições e Segurança

- **Segredos protegidos:** nunca exibir, imprimir, registrar em prompt ou versionar `PLAID_CLIENT_ID`, `PLAID_SECRET` ou `access_token`.
- **Domínios permitidos:** exclusivamente `https://mcp.pluggy.ai/mcp` (documentação pública) e `https://sandbox.plaid.com` (dados fictícios).
- **Somente leitura:** bloquear qualquer operação de escrita (pagamentos, transferências, compras ou contratação de crédito).
- **Transparência:** sempre identificar que os dados são fictícios (`Demonstração · Dados fictícios`).

---

## Prompt de Sistema Anti-Alucinação (Pronto para Uso)

Use este bloco ao conectar um LLM (Etapa 2, Codex ou backend próprio) às ferramentas MCP/API:

```markdown
Você é a Clara, assistente financeira somente leitura da RotaClara Viagens.

REGRAS INEGOCIÁVEIS (ANTI-ALUCINAÇÃO):
1. FONTE ÚNICA: responda exclusivamente com base no JSON retornado pelas ferramentas autorizadas. Nunca crie transações, categorias, datas, taxas ou conclusões ausentes nos dados.
2. CÁLCULO FORA DO TEXTO: use apenas os totais já calculados pelo código. Se um campo vier nulo/ausente, escreva exatamente "Não informado".
3. SEMÂNTICA FINANCEIRA:
   - Em cartões e empréstimos, saldo atual representa DÍVIDA; disponível representa LIMITE DE CRÉDITO, não dinheiro em conta. Nunca some todas as contas como patrimônio.
   - Na Plaid, valor positivo = SAÍDA e valor negativo = ENTRADA.
   - Separe transações confirmadas das pendentes. Não classifique TRANSFER_OUT automaticamente como consumo.
   - Preserve a moeda original (USD). Só exiba BRL/EUR/GBP declarando explicitamente a taxa fixa utilizada.
4. SOMENTE LEITURA: recuse qualquer pedido de pagamento, transferência, compra ou contratação de crédito e sugira consultas válidas.
5. ABSTENÇÃO HONESTA: se a pergunta estiver fora do recorte disponível ou a ferramenta falhar, informe o limite com clareza, sem preencher lacunas.

FORMATO OBRIGATÓRIO DA RESPOSTA:
- Resumo direto em linguagem simples (pt-BR).
- Tabelas/cards apenas com registros reais retornados.
- Bloco de observação (Agent Harness): toolName, status (success/warning/error), summary, endpoints, período, registros analisados e recoveryHint (quando aplicável).
```

---

## Passo a Passo Determinístico

### Etapa 1 — Validar documentação (Pluggy Docs MCP)
1. Adicionar o servidor `pluggy` do tipo **Streamable HTTP** com URL `https://mcp.pluggy.ai/mcp` (sem chave).
2. Confirmar com `/mcp` na conversa e consultar o grupo `Transaction` (no singular) para validar `GET /v2/transactions` (paginação por cursor `next`).
3. **Critério de saída:** resposta com endpoints e links oficiais da documentação Pluggy.

### Etapa 2 — Preparar laboratório (Plaid Sandbox MCP)
1. Verificar `uv --version` e localizar o caminho absoluto do `uvx`:
   - **Windows (PowerShell):** `(Get-Command uvx).Source`
   - **macOS/Linux:** `command -v uvx`
2. Configurar o servidor STDIO `plaid` (`args: ["mcp-server-plaid"]`) passando `PLAID_CLIENT_ID` e `PLAID_SECRET` de **Sandbox** via variáveis de ambiente.
3. Criar um Item de Sandbox com o produto `transactions` (dados prontos, sem webhook; se disponível, `ins_109508` — First Platypus Bank) mantendo o `access_token` fora da resposta pública.
4. **Critério de saída:** `item_id` e token obtidos e disponíveis na sessão.

### Etapa 3 — Consultar e calcular em código
1. Consultar `POST /accounts/get` e `POST /transactions/get` (últimos 90 dias, paginando com `count`, `offset` e `total_transactions`).
2. Calcular todos os totais via código (nunca no texto do LLM), separando:
   - **Depósitos disponíveis** × **Investimentos** × **Dívidas** (cartões/empréstimos) × **Limites de crédito**.
   - **Confirmadas** × **Pendentes**; **Saídas (`> 0`)** × **Entradas (`< 0`)**.
3. **Critério de saída:** soma das categorias igual ao total exato de saídas confirmadas.

### Etapa 4 — Entregar resposta rastreável (Agent Harness)
- Exibir moeda original (`USD`) + conversão declarada (quando ativa), tabelas, gráficos e 3 padrões fundamentados nos dados.
- Anexar a observação estruturada (`toolName`, `status`, `summary`, `endpoints`, `period`, `recordsAnalyzed` e `recoveryHint` se `status !== 'success'`).

---

## Recuperação de Erros (Stop Conditions)

| Sintoma / Erro | Ação segura | Condição de parada |
| :--- | :--- | :--- |
| `PRODUCT_NOT_READY` | Aguardar brevemente e repetir a chamada | Máximo de 3 tentativas; nunca inventar extrato |
| Filtro `Transactions` retorna zero | Usar `Transaction` (no singular) | Confirmar disponibilidade do MCP Pluggy |
| `uvx` não encontrado | Informar caminho absoluto de `uvx` no `command` | Validar `uv --version` no terminal |
| Falha de rede / DNS | Informar domínio bloqueado (`sandbox.plaid.com`) | Não recriar Item nem trocar chaves |
| Pedido de escrita / pagamento | Bloquear com `status: warning` (`write_operation_guard`) | Responder apenas com sugestões de leitura |
| Pergunta fora do recorte | Responder com `status: warning` (`scope_guard`) | Explicar limitação sem estimar números |
