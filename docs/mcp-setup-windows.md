# Guia de Configuração MCP no Windows (Pluggy + Plaid Sandbox)

O guia prático original foi gravado em macOS. Este documento adapta os comandos, caminhos e verificações para **Windows (PowerShell)**, mantendo todas as credenciais protegidas.

---

## 1. Conectar o MCP da Pluggy (Streamable HTTP — sem chave)

Nas configurações de MCP do seu cliente de IA (Codex, Antigravity ou compatível):

| Campo | Valor |
| :--- | :--- |
| **Nome** | `pluggy` |
| **Tipo** | `Streamable HTTP` / `HTTP com streaming` |
| **URL** | `https://mcp.pluggy.ai/mcp` |
| **Autenticação / Cabeçalhos** | Deixar vazios (apenas consulta à documentação) |

Se editar o arquivo de configuração `config.toml` diretamente (`%USERPROFILE%\.codex\config.toml`):

```toml
[mcp_servers.pluggy]
url = "https://mcp.pluggy.ai/mcp"
```

### Verificação (Prompts P01 e P02)
1. Salve, reinicie a sessão e digite `/mcp` para confirmar que `pluggy` está listado.
2. Execute o prompt **P01**:
   > *"Teste o MCP pluggy usando apenas a documentação. Liste os endpoints do grupo Transaction e informe método, caminho e finalidade. Se as ferramentas não estiverem disponíveis nesta conversa, diga isso claramente. Não consulte contas e não execute operações de escrita."*
   *(Atenção: o nome do grupo na Pluggy é `Transaction`, no singular.)*
3. Execute o prompt **P02**:
   > *"Use o MCP da Pluggy para explicar, como se eu não fosse técnico: 1. O que é a Pluggy? 2. O que é um Item? 3. Qual é a diferença entre Item, conta e transação? 4. Dê um exemplo simples mostrando como essas três coisas se relacionam. Consulte a documentação e mostre os links das fontes usadas."*

---

## 2. Preparar o `uv` e o `uvx` no Windows

No PowerShell:

```powershell
# Verificar se o uv já está instalado
uv --version

# Se não estiver instalado, instalar via script oficial da Astral:
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
```

Feche e reabra o PowerShell e localize o caminho absoluto do `uvx.exe`:

```powershell
(Get-Command uvx).Source
# Exemplo no Windows:
# C:\Users\SEU_USUARIO\.local\bin\uvx.exe
```

---

## 3. Conectar o MCP da Plaid Sandbox (STDIO)

1. Acesse `https://dashboard.plaid.com/` e vá em **Developers > Keys** (ou **Getting started > Sandbox**).
2. Copie o **Client ID** e o **Sandbox Secret** (nunca compartilhe ou versione esses valores).
3. Adicione o servidor no formulário MCP ou no `%USERPROFILE%\.codex\config.toml`:

```toml
[mcp_servers.plaid]
command = "C:\\Users\\SEU_USUARIO\\.local\\bin\\uvx.exe"
args = ["mcp-server-plaid"]
startup_timeout_sec = 60

[mcp_servers.plaid.env]
PLAID_CLIENT_ID = "COLE_SEU_CLIENT_ID"
PLAID_SECRET = "COLE_SEU_SANDBOX_SECRET"
```

*(Dica: no TOML do Windows, use barras duplas `\\` ou barras normais `/` no caminho do `uvx.exe`.)*

### Testar, criar Item e consultar (Prompts P05, P06 e P07)
- **P05:** confira `/mcp` e peça explicação de Item de Sandbox, `/accounts/get` e `/transactions/get` sem exibir credenciais.
- **P06:** crie um Item de Sandbox com o produto `transactions` (dados prontos, sem webhook; se permitir instituição, `First Platypus Bank`, `ins_109508`).
- **P07:** consulte `/accounts/get` e `/transactions/get` (últimos 90 dias, paginando com `count`, `offset` e `total_transactions`) exclusivamente em `https://sandbox.plaid.com`.

---

## 4. Solução de Erros Comuns (Guia p. 23)

| Sintoma | Como resolver no Windows |
| :--- | :--- |
| `uv` não reconhecido | Instale com `irm https://astral.sh/uv/install.ps1 \| iex`, reabra o PowerShell e teste `uv --version`. |
| `uvx` não encontrado pelo cliente MCP | Informe o caminho completo retornado por `(Get-Command uvx).Source` no campo `command`. |
| Servidor habilitado sem ferramentas | Salve, feche completamente o aplicativo e abra uma nova conversa. |
| Nenhum endpoint no filtro `Transactions` | Use `Transaction` (no singular), conforme retornado pela Pluggy. |
| Erro de sintaxe no `config.toml` | Confira aspas, colchetes, barras `\\` no Windows e se não há seção `[mcp_servers.plaid]` duplicada. |
| Erro de autenticação Plaid | Verifique `PLAID_CLIENT_ID` e `PLAID_SECRET` (chave de **Sandbox**, não de Produção). |
| `PRODUCT_NOT_READY` | Aguarde alguns segundos e tente novamente (até 3 tentativas), sem inventar dados. |
| Falha de rede / DNS | Confira internet e permissão de rede do ambiente apenas para `sandbox.plaid.com`. |
