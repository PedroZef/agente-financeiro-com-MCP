import { X } from 'lucide-react';

interface ArchitectureModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ArchitectureModal({ isOpen, onClose }: ArchitectureModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0e0f0c]/55 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[30px] bg-white p-6 shadow-[0_0_0_1px_rgba(14,15,12,0.12)] dark:bg-[#181c17] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.14)] space-y-4">
        <div className="flex items-start justify-between gap-4 border-b border-[#0e0f0c]/12 pb-3 dark:border-white/12">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-[#0e0f0c] dark:text-white">
              Como funciona este Agente Financeiro com MCP
            </h2>
            <p className="text-xs font-medium text-[#454745] dark:text-[#a6aca3]">
              Arquitetura Pluggy Docs MCP + Plaid Sandbox + Contrato Agent Harness
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[#454745] transition hover:bg-[#e8ebe6] dark:text-[#a6aca3] dark:hover:bg-white/10"
            aria-label="Fechar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3 text-xs sm:text-sm text-[#0e0f0c] dark:text-[#f4f7f2] leading-relaxed">
          <div className="rounded-[20px] bg-[#e2f6d5]/55 p-4 shadow-[0_0_0_1px_rgba(22,51,0,0.16)] dark:bg-[#9fe870]/12 dark:shadow-[0_0_0_1px_rgba(159,232,112,0.28)]">
            <p className="font-semibold text-[#163300] dark:text-[#9fe870]">
              1. Onde o cliente já está (Agência de Viagens RotaClara)
            </p>
            <p className="mt-1 text-[#454745] dark:text-[#b5bab2]">
              Em vez de abrir outro aplicativo bancário, o cliente consulta seus
              saldos, dívidas, limites e padrões de gasto diretamente dentro do
              atendimento da viagem, antes de tomar uma decisão financeira.
            </p>
          </div>

          <div className="rounded-[20px] bg-white p-4 shadow-[0_0_0_1px_rgba(14,15,12,0.12)] dark:bg-[#121511] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.12)]">
            <p className="font-semibold text-[#0e0f0c] dark:text-white">
              2. Papel de cada plataforma no MCP
            </p>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[#454745] dark:text-[#b5bab2]">
              <li>
                <strong className="text-[#0e0f0c] dark:text-white">Pluggy Docs MCP</strong> (
                <code>https://mcp.pluggy.ai/mcp</code>): fornece documentação e
                endpoints do contexto brasileiro (Item, Conta, Transação,
                paginação por cursor em <code>GET /v2/transactions</code>).
              </li>
              <li>
                <strong className="text-[#0e0f0c] dark:text-white">Plaid Sandbox MCP + API</strong> (
                <code>https://sandbox.plaid.com</code>): fornece o laboratório
                bancário com dados fictícios (14 contas e 48 transações confirmadas
                via <code>POST /accounts/get</code> e <code>POST /transactions/get</code>).
              </li>
            </ul>
          </div>

          <div className="rounded-[20px] bg-white p-4 shadow-[0_0_0_1px_rgba(14,15,12,0.12)] dark:bg-[#121511] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.12)]">
            <p className="font-semibold text-[#0e0f0c] dark:text-white">
              3. Contrato Agent Harness (Ferramentas & Observações)
            </p>
            <p className="mt-1 text-[#454745] dark:text-[#b5bab2]">
              Cada resposta executa uma ferramenta explícita (ex.:{' '}
              <code>plaid_get_accounts</code>, <code>plaid_get_transactions</code>,{' '}
              <code>travel_budget_simulator</code> ou <code>write_operation_guard</code>)
              e retorna uma observação estruturada com <code>status</code>,{' '}
              <code>summary</code> e <code>recoveryHint</code> para evitar alucinações.
            </p>
          </div>

          <div className="rounded-[20px] bg-[#ffd11a]/20 p-4 text-[#0e0f0c] shadow-[0_0_0_1px_rgba(22,51,0,0.18)] dark:bg-[#ffd11a]/15 dark:text-white dark:shadow-[0_0_0_1px_rgba(255,209,26,0.3)]">
            <p className="font-semibold text-[#163300] dark:text-[#ffd11a]">
              4. Etapa 1 (atual) vs. Etapa 2 (backend futuro)
            </p>
            <p className="mt-1 text-[#454745] dark:text-[#b5bab2]">
              Esta versão web roda na <strong className="text-[#0e0f0c] dark:text-white">Etapa 1</strong>{' '}
              com a base fictícia local do ensaio, sem chaves no navegador. Para ativar a{' '}
              <strong className="text-[#0e0f0c] dark:text-white">Etapa 2</strong>, basta conectar um
              backend seguro com as variáveis <code>PLAID_CLIENT_ID</code>,{' '}
              <code>PLAID_SECRET</code> e <code>PLAID_ACCESS_TOKEN</code> apenas no servidor.
            </p>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-[#9fe870] px-5 py-2 text-xs font-semibold text-[#163300] transition hover:scale-105 hover:bg-[#cdffad] active:scale-95"
          >
            Entendi
          </button>
        </div>
      </div>
    </div>
  );
}
