import { useState } from 'react';
import {
  Filter,
  MessageSquare,
  Plane,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Account, ConversationSession } from '../types/finance';
import {
  DisplayCurrency,
  formatAmountWithConversion,
  formatUSD,
} from '../utils/formatters';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: ConversationSession[];
  activeSessionId: string;
  onSelectSession: (id: string) => void;
  onNewSession: () => void;
  onClearHistory: () => void;
  onQuickQuery: (query: string) => void;
  accounts: Account[];
  displayCurrency: DisplayCurrency;
}

const TRAVEL_ITINERARIES = [
  { id: 'recife', region: 'Brasil', destination: 'Recife', label: 'Recife · 5 dias', costUsd: 620 },
  { id: 'juazeiro', region: 'Brasil', destination: 'Juazeiro do Norte', label: 'Juazeiro do Norte · 4 dias', costUsd: 380 },
  { id: 'gramado', region: 'Brasil', destination: 'Gramado', label: 'Gramado · 5 dias', costUsd: 780 },
  { id: 'lisboa', region: 'Internacional', destination: 'Lisboa', label: 'Lisboa · 7 dias', costUsd: 1500 },
  { id: 'bariloche', region: 'Internacional', destination: 'Bariloche', label: 'Bariloche · 5 dias', costUsd: 950 },
  { id: 'orlando', region: 'Internacional', destination: 'Orlando', label: 'Orlando · 8 dias', costUsd: 2800 },
  { id: 'toquio', region: 'Internacional', destination: 'Tóquio', label: 'Tóquio · 10 dias', costUsd: 4200 },
] as const;

const CATEGORY_OPTIONS = [
  { label: 'Todas as categorias', value: '' },
  { label: 'Alimentação e bebidas', value: 'alimentação' },
  { label: 'Transporte', value: 'transporte' },
  { label: 'Viagens', value: 'viagens' },
  { label: 'Transferências de saída', value: 'transferências' },
  { label: 'Pagamentos de empréstimos/dívidas', value: 'empréstimos' },
  { label: 'Aluguel e contas', value: 'aluguel' },
  { label: 'Mercadorias em geral', value: 'mercadorias' },
  { label: 'Cuidados pessoais', value: 'cuidados pessoais' },
];

const PERIOD_OPTIONS = [
  { label: '90 dias (28/06 a 25/09/2026)', value: '' },
  { label: 'Setembro/2026', value: 'setembro' },
  { label: 'Agosto/2026', value: 'agosto' },
  { label: 'Julho/2026', value: 'julho' },
  { label: 'Junho/2026', value: 'junho' },
  { label: 'Últimos 30 dias', value: 'últimos 30 dias' },
];

export function Sidebar({
  isOpen,
  onClose,
  sessions,
  activeSessionId,
  onSelectSession,
  onNewSession,
  onClearHistory,
  onQuickQuery,
  accounts,
  displayCurrency,
}: SidebarProps) {
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [selectedAccount, setSelectedAccount] = useState('');
  const [selectedItineraryId, setSelectedItineraryId] = useState<string>(TRAVEL_ITINERARIES[0].id);
  const activeItinerary =
    TRAVEL_ITINERARIES.find((item) => item.id === selectedItineraryId) ?? TRAVEL_ITINERARIES[0];
  const tripEstimate = formatAmountWithConversion(activeItinerary.costUsd, displayCurrency);

  const handleApplyFilter = () => {
    const parts: string[] = ['Filtrar transações'];
    if (selectedCategory) parts.push(`de ${selectedCategory}`);
    if (selectedAccount) parts.push(`na conta ${selectedAccount}`);
    if (selectedPeriod) parts.push(`em ${selectedPeriod}`);
    onQuickQuery(parts.join(' '));
    onClose();
  };

  const sidebarContent = (
    <div className="flex h-full w-76 flex-col border-r border-[#0e0f0c]/12 bg-white transition-colors duration-200 dark:border-white/12 dark:bg-[#141713]">
      {/* Brand */}
      <div className="flex items-center justify-between border-b border-[#0e0f0c]/12 px-4 py-3.5 dark:border-white/12">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#9fe870] text-sm font-black tracking-tight text-[#163300]">
            RC
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight text-[#0e0f0c] dark:text-white">
              RotaClara
            </p>
            <p className="text-[11px] font-medium text-[#454745] dark:text-[#a6aca3]">
              Viagens + Finanças MCP
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full p-1.5 text-[#454745] transition hover:bg-[#e8ebe6] dark:text-[#a6aca3] dark:hover:bg-white/10 lg:hidden"
          aria-label="Fechar menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* New Chat — Wise Primary Green Pill */}
        <button
          type="button"
          onClick={() => {
            onNewSession();
            onClose();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#9fe870] px-4 py-2.5 text-xs font-semibold text-[#163300] transition hover:scale-105 hover:bg-[#cdffad] active:scale-95"
        >
          <Plus className="h-4 w-4" />
          Nova conversa
        </button>

        {/* Travel Context Card — Wise Dark Green Feature Card */}
        <div className="rounded-[24px] bg-[#163300] p-4 text-white space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#9fe870]">
            <Plane className="h-4 w-4" />
            <span>Roteiros em análise</span>
          </div>
          <select
            aria-label="Selecionar roteiro de viagem"
            value={selectedItineraryId}
            onChange={(e) => setSelectedItineraryId(e.target.value)}
            className="w-full rounded-[10px] border border-white/20 bg-[#0e2200] px-2.5 py-2 text-xs font-semibold text-white focus:border-[#9fe870] focus:outline-none cursor-pointer"
          >
            <optgroup label="Brasil">
              {TRAVEL_ITINERARIES.filter((item) => item.region === 'Brasil').map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label} — {formatUSD(item.costUsd)}
                </option>
              ))}
            </optgroup>
            <optgroup label="Internacional">
              {TRAVEL_ITINERARIES.filter((item) => item.region === 'Internacional').map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label} — {formatUSD(item.costUsd)}
                </option>
              ))}
            </optgroup>
          </select>
          <div className="space-y-0.5">
            <p className="tabular-nums text-lg font-bold text-[#9fe870]">
              {tripEstimate.primary}
            </p>
            {tripEstimate.converted && (
              <p className="tabular-nums text-xs font-medium text-[#e2f6d5]">
                {tripEstimate.converted}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              onQuickQuery(
                `Simular viagem para ${activeItinerary.destination} (${formatUSD(activeItinerary.costUsd)})`
              );
              onClose();
            }}
            className="w-full rounded-full bg-[#9fe870] px-3 py-2 text-xs font-semibold text-[#163300] transition hover:scale-105 hover:bg-[#cdffad] active:scale-95"
          >
            Simular no meu orçamento
          </button>
        </div>

        {/* Advanced Filters — Ring Shadow Card */}
        <div className="space-y-3 rounded-[24px] bg-white p-4 shadow-[0_0_0_1px_rgba(14,15,12,0.12)] dark:bg-[#1b1f1a] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.12)]">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0e0f0c] dark:text-white">
            <Filter className="h-3.5 w-3.5 text-[#163300] dark:text-[#9fe870]" />
            <span>Filtros avançados no chat</span>
          </div>

          <div className="space-y-2.5">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#454745] dark:text-[#a6aca3]">
                Categoria
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full rounded-[10px] border border-[#0e0f0c]/15 bg-[#f7f9f6] px-2.5 py-2 text-xs font-medium text-[#0e0f0c] focus:border-[#163300] focus:outline-none dark:border-white/15 dark:bg-[#0e0f0c] dark:text-white dark:focus:border-[#9fe870]"
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.label} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#454745] dark:text-[#a6aca3]">
                Período
              </label>
              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="w-full rounded-[10px] border border-[#0e0f0c]/15 bg-[#f7f9f6] px-2.5 py-2 text-xs font-medium text-[#0e0f0c] focus:border-[#163300] focus:outline-none dark:border-white/15 dark:bg-[#0e0f0c] dark:text-white dark:focus:border-[#9fe870]"
              >
                {PERIOD_OPTIONS.map((opt) => (
                  <option key={opt.label} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#454745] dark:text-[#a6aca3]">
                Conta
              </label>
              <select
                value={selectedAccount}
                onChange={(e) => setSelectedAccount(e.target.value)}
                className="w-full rounded-[10px] border border-[#0e0f0c]/15 bg-[#f7f9f6] px-2.5 py-2 text-xs font-medium text-[#0e0f0c] focus:border-[#163300] focus:outline-none dark:border-white/15 dark:bg-[#0e0f0c] dark:text-white dark:focus:border-[#9fe870]"
              >
                <option value="">Todas as contas</option>
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.name}>
                    {acc.name} ({acc.displayType})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleApplyFilter}
              className="w-full rounded-full bg-[#163300]/[0.08] px-3 py-2 text-xs font-semibold text-[#0e0f0c] transition hover:scale-105 hover:bg-[#9fe870] hover:text-[#163300] active:scale-95 dark:bg-white/10 dark:text-white dark:hover:bg-[#9fe870] dark:hover:text-[#163300]"
            >
              Consultar no chat
            </button>
          </div>
        </div>

        {/* Conversation History */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[#868685]">
              Histórico ({sessions.length})
            </span>
            {sessions.length > 1 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#868685] hover:text-[#d03238]"
              >
                <Trash2 className="h-3 w-3" />
                Limpar
              </button>
            )}
          </div>

          <div className="space-y-1">
            {sessions.map((session) => {
              const active = session.id === activeSessionId;
              return (
                <button
                  key={session.id}
                  type="button"
                  onClick={() => {
                    onSelectSession(session.id);
                    onClose();
                  }}
                  className={`flex w-full items-center gap-2 rounded-full px-3 py-2 text-left text-xs transition ${
                    active
                      ? 'bg-[#e2f6d5] font-semibold text-[#163300] dark:bg-[#9fe870]/20 dark:text-[#9fe870]'
                      : 'font-medium text-[#454745] hover:bg-[#cdffad]/40 hover:text-[#0e0f0c] dark:text-[#d0d5cd] dark:hover:bg-white/10 dark:hover:text-white'
                  }`}
                >
                  <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{session.title}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Honest Mode & Author Footer */}
      <div className="border-t border-[#0e0f0c]/12 bg-[#f7f9f6] px-4 py-3 text-[11px] text-[#454745] dark:border-white/12 dark:bg-[#0e0f0c] dark:text-[#a6aca3]">
        <div className="flex items-center gap-2 font-semibold text-[#0e0f0c] dark:text-white">
          <span className="h-2 w-2 rounded-full bg-[#ffd11a]" />
          <span>Modo local demonstrativo</span>
        </div>
        <p className="mt-0.5 text-[10px] leading-snug text-[#868685]">
          Etapa 1 ativa (sem backend conectado). Dados fictícios da Plaid Sandbox.
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{sidebarContent}</aside>

      {isOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0e0f0c]/45"
            onClick={onClose}
            aria-hidden="true"
          />
          <div className="relative z-50 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
