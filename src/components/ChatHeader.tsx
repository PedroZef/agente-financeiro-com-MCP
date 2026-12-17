import { Coins, Info, Menu, Moon, ShieldAlert, Sun } from 'lucide-react';
import { CURRENCY_CONFIG, DisplayCurrency } from '../utils/formatters';

interface ChatHeaderProps {
  onOpenSidebar: () => void;
  onOpenArchitecture: () => void;
  displayCurrency: DisplayCurrency;
  onChangeCurrency: (currency: DisplayCurrency) => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
}

export function ChatHeader({
  onOpenSidebar,
  onOpenArchitecture,
  displayCurrency,
  onChangeCurrency,
  isDarkMode,
  onToggleDarkMode,
}: ChatHeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-[#0e0f0c]/12 bg-white/95 px-4 py-3 backdrop-blur transition-colors duration-200 dark:border-white/12 dark:bg-[#141713]/95 sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#163300]/[0.08] text-[#0e0f0c] transition hover:scale-105 hover:bg-[#cdffad]/60 active:scale-95 dark:bg-white/10 dark:text-[#9fe870] dark:hover:bg-white/20 lg:hidden"
          aria-label="Abrir menu lateral"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#9fe870] text-sm font-black tracking-tight text-[#163300] lg:hidden">
          RC
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-sm font-bold tracking-tight text-[#0e0f0c] dark:text-white sm:text-base">
              Clara
            </h1>
            <span className="hidden rounded-full bg-[#e2f6d5] px-2.5 py-0.5 text-[11px] font-semibold text-[#163300] dark:bg-[#9fe870]/20 dark:text-[#9fe870] sm:inline-block">
              Agência de Viagens
            </span>
          </div>
          <p className="truncate text-xs font-medium text-[#454745] dark:text-[#a6aca3]">
            Assistente financeira · Ref. 25/09/2026
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <label className="inline-flex items-center gap-1.5 rounded-full bg-[#163300]/[0.08] px-3 py-1.5 text-xs font-semibold text-[#0e0f0c] transition hover:bg-[#cdffad]/60 dark:bg-white/10 dark:text-white dark:hover:bg-white/15">
          <Coins className="h-3.5 w-3.5 shrink-0 text-[#163300] dark:text-[#9fe870]" />
          <select
            aria-label="Moeda de conversão"
            value={displayCurrency}
            onChange={(e) => onChangeCurrency(e.target.value as DisplayCurrency)}
            className="cursor-pointer bg-transparent text-xs font-semibold text-[#0e0f0c] focus:outline-none dark:bg-[#141713] dark:text-white"
          >
            {(Object.keys(CURRENCY_CONFIG) as DisplayCurrency[]).map((code) => (
              <option key={code} value={code}>
                {CURRENCY_CONFIG[code].label}
              </option>
            ))}
          </select>
        </label>

        <span
          className="hidden items-center gap-1.5 rounded-full bg-[#ffd11a]/25 px-3 py-1.5 text-[11px] font-semibold text-[#163300] dark:bg-[#ffd11a]/20 dark:text-[#ffd11a] md:inline-flex"
          title="Todos os dados bancários exibidos são fictícios, oriundos da Plaid Sandbox."
        >
          <ShieldAlert className="h-3.5 w-3.5" />
          <span>Demonstração · Dados fictícios</span>
        </span>

        <button
          type="button"
          onClick={onOpenArchitecture}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#163300]/[0.08] px-3 py-1.5 text-xs font-semibold text-[#0e0f0c] transition hover:scale-105 hover:bg-[#cdffad]/60 active:scale-95 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
          aria-label="Como funciona (MCP)"
        >
          <Info className="h-3.5 w-3.5 text-[#163300] dark:text-[#9fe870]" />
          <span className="hidden lg:inline">Como funciona (MCP)</span>
        </button>

        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label={isDarkMode ? 'Ativar modo claro' : 'Ativar modo escuro'}
          title={isDarkMode ? 'Ativar modo claro' : 'Ativar modo escuro'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#163300]/[0.08] text-[#0e0f0c] transition hover:scale-105 hover:bg-[#9fe870] hover:text-[#163300] active:scale-95 dark:bg-white/10 dark:text-[#9fe870] dark:hover:bg-[#9fe870] dark:hover:text-[#163300]"
        >
          {isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
}
