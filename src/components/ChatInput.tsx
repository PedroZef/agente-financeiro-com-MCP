import { KeyboardEvent, useState } from 'react';
import { Loader2, SendHorizontal } from 'lucide-react';

interface ChatInputProps {
  onSend: (text: string) => void;
  isLoading: boolean;
}

export function ChatInput({ onSend, isLoading }: ChatInputProps) {
  const [value, setValue] = useState('');

  const handleSubmit = () => {
    const trimmed = value.trim();
    if (!trimmed || isLoading) return;
    onSend(trimmed);
    setValue('');
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="border-t border-[#0e0f0c]/12 bg-white px-3 py-3 transition-colors duration-200 dark:border-white/12 dark:bg-[#141713] sm:px-6">
      <div className="mx-auto max-w-4xl space-y-2.5">
        <div className="flex items-end gap-2 rounded-[24px] bg-[#f7f9f6] p-2 shadow-[0_0_0_1px_rgba(14,15,12,0.12)] focus-within:shadow-[0_0_0_2px_#163300] dark:bg-[#1b1f1a] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.14)] dark:focus-within:shadow-[0_0_0_2px_#9fe870]">
          <textarea
            rows={1}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            placeholder="Pergunte sobre contas, saldos, gastos por categoria/período ou simule sua viagem..."
            className="max-h-32 min-h-[40px] flex-1 resize-none bg-transparent px-3 py-2 text-sm font-medium text-[#0e0f0c] placeholder-[#868685] focus:outline-none disabled:opacity-60 dark:text-white"
            aria-label="Mensagem para a assistente Clara"
          />
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isLoading || value.trim().length === 0}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#9fe870] text-[#163300] transition hover:scale-105 hover:bg-[#cdffad] active:scale-95 disabled:cursor-not-allowed disabled:bg-[#e8ebe6] disabled:text-[#868685] disabled:hover:scale-100 dark:disabled:bg-white/10"
            aria-label="Enviar mensagem"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <SendHorizontal className="h-4 w-4" />
            )}
          </button>
        </div>

        <p className="text-center text-[11px] font-semibold text-[#163300] dark:text-[#9fe870]">
          Pedro Zeferino da Silva - 2026
        </p>
      </div>
    </div>
  );
}
