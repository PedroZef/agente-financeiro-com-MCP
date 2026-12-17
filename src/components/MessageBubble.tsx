import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  Terminal,
} from 'lucide-react';
import { ChatAttachment, ChatMessage } from '../types/finance';
import {
  DisplayCurrency,
  formatAmountWithConversion,
  formatDateBR,
  getDeclaredRateNote,
} from '../utils/formatters';

interface MessageBubbleProps {
  message: ChatMessage;
  onSelectSuggestion: (text: string) => void;
  isLatest: boolean;
  displayCurrency: DisplayCurrency;
}

function renderFormattedParagraphs(text: string) {
  return text.split('\n').map((line, index) => {
    if (!line.trim()) {
      return <div key={index} className="h-2" />;
    }
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return (
      <p key={index} className="leading-relaxed">
        {parts.map((part, i) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={i} className="font-semibold text-[#0e0f0c] dark:text-white">
                {part.slice(2, -2)}
              </strong>
            );
          }
          if (part.startsWith('`') && part.endsWith('`')) {
            return (
              <code
                key={i}
                className="rounded-md bg-[#e2f6d5] px-1.5 py-0.5 font-mono text-[12px] font-semibold text-[#163300] dark:bg-[#9fe870]/20 dark:text-[#9fe870]"
              >
                {part.slice(1, -1)}
              </code>
            );
          }
          return <span key={i}>{part}</span>;
        })}
      </p>
    );
  });
}

function AttachmentView({
  attachment,
  displayCurrency,
}: {
  attachment: ChatAttachment;
  displayCurrency: DisplayCurrency;
}) {
  if (attachment.type === 'summary-cards') {
    const toneStyles = {
      positive:
        'bg-[#e2f6d5]/55 shadow-[0_0_0_1px_rgba(22,51,0,0.16)] dark:bg-[#9fe870]/12 dark:shadow-[0_0_0_1px_rgba(159,232,112,0.28)]',
      debt: 'bg-[#d03238]/[0.06] shadow-[0_0_0_1px_rgba(208,50,56,0.22)] dark:bg-[#d03238]/15 dark:shadow-[0_0_0_1px_rgba(255,123,128,0.3)]',
      credit:
        'bg-[#38c8ff]/[0.10] shadow-[0_0_0_1px_rgba(14,15,12,0.12)] dark:bg-[#38c8ff]/12 dark:shadow-[0_0_0_1px_rgba(56,200,255,0.28)]',
      neutral:
        'bg-[#e8ebe6]/65 shadow-[0_0_0_1px_rgba(14,15,12,0.12)] dark:bg-[#121511] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.12)]',
    };
    const valueStyles = {
      positive: 'text-[#054d28] dark:text-[#9fe870]',
      debt: 'text-[#d03238] dark:text-[#ff7b80]',
      credit: 'text-[#0e0f0c] dark:text-[#7cdbff]',
      neutral: 'text-[#0e0f0c] dark:text-white',
    };

    return (
      <div className="space-y-2.5">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-[#454745] dark:text-[#a6aca3]">
          {attachment.title}
        </h4>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {attachment.items.map((item) => {
            const converted =
              item.rawUsdValue !== undefined
                ? formatAmountWithConversion(item.rawUsdValue, displayCurrency).converted
                : null;
            return (
              <div
                key={item.label}
                className={`rounded-[20px] p-3.5 ${toneStyles[item.tone]}`}
              >
                <p className="text-xs font-semibold text-[#454745] dark:text-[#b5bab2]">
                  {item.label}
                </p>
                <p
                  className={`tabular-nums mt-1 text-lg font-bold tracking-tight ${valueStyles[item.tone]}`}
                >
                  {item.value}
                </p>
                {converted && (
                  <p className="tabular-nums text-xs font-semibold text-[#163300] dark:text-[#e2f6d5]">
                    {converted}
                  </p>
                )}
                <p className="mt-1 text-[11px] leading-snug text-[#454745] dark:text-[#a6aca3]">
                  {item.helper}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (attachment.type === 'accounts-table') {
    return (
      <div className="space-y-2.5">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-[#454745] dark:text-[#a6aca3]">
          {attachment.title}
        </h4>
        <div className="overflow-x-auto rounded-[24px] bg-white shadow-[0_0_0_1px_rgba(14,15,12,0.12)] dark:bg-[#121511] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.12)]">
          <table className="min-w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#e8ebe6] text-[11px] font-semibold uppercase tracking-wide text-[#163300] dark:bg-[#212720] dark:text-[#9fe870]">
              <tr>
                <th className="px-4 py-3">Conta</th>
                <th className="px-4 py-3">Tipo</th>
                <th className="px-4 py-3 text-right">Saldo atual</th>
                <th className="px-4 py-3 text-right">Disponível</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0e0f0c]/8 dark:divide-white/8">
              {attachment.accounts.map((acc) => {
                const isDebt = acc.category === 'credit' || acc.category === 'loan';
                const currentFmt = formatAmountWithConversion(acc.currentBalance, displayCurrency);
                const availableFmt = formatAmountWithConversion(acc.availableBalance, displayCurrency);
                return (
                  <tr key={acc.id} className="hover:bg-[#e2f6d5]/30 dark:hover:bg-white/5">
                    <td className="px-4 py-2.5 font-semibold text-[#0e0f0c] dark:text-white">
                      {acc.name}
                    </td>
                    <td className="px-4 py-2.5 text-[#454745] dark:text-[#a6aca3]">
                      {acc.displayType}
                    </td>
                    <td
                      className={`tabular-nums px-4 py-2.5 text-right font-semibold ${
                        isDebt ? 'text-[#d03238] dark:text-[#ff7b80]' : 'text-[#0e0f0c] dark:text-white'
                      }`}
                    >
                      <span>
                        {currentFmt.primary}
                        {isDebt ? ' (dívida)' : ''}
                      </span>
                      {currentFmt.converted && (
                        <span className="block text-[11px] font-medium text-[#454745] dark:text-[#a6aca3]">
                          {currentFmt.converted}
                        </span>
                      )}
                    </td>
                    <td className="tabular-nums px-4 py-2.5 text-right text-[#454745] dark:text-[#a6aca3]">
                      {acc.availableBalance !== null ? (
                        <>
                          <span className="font-medium text-[#0e0f0c] dark:text-white">
                            {availableFmt.primary}
                            {isDebt ? ' (limite)' : ''}
                          </span>
                          {availableFmt.converted && (
                            <span className="block text-[11px] text-[#868685]">
                              {availableFmt.converted}
                            </span>
                          )}
                        </>
                      ) : (
                        'Não informado'
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (attachment.type === 'transactions-table') {
    return (
      <div className="space-y-2.5">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-[#454745] dark:text-[#a6aca3]">
          {attachment.title}
        </h4>
        <div className="overflow-x-auto rounded-[24px] bg-white shadow-[0_0_0_1px_rgba(14,15,12,0.12)] dark:bg-[#121511] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.12)]">
          <table className="min-w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#e8ebe6] text-[11px] font-semibold uppercase tracking-wide text-[#163300] dark:bg-[#212720] dark:text-[#9fe870]">
              <tr>
                <th className="px-4 py-3">Data</th>
                <th className="px-4 py-3">Descrição</th>
                <th className="px-4 py-3">Conta</th>
                <th className="px-4 py-3">Categoria</th>
                <th className="px-4 py-3 text-right">Valor</th>
                <th className="px-4 py-3">Situação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0e0f0c]/8 dark:divide-white/8">
              {attachment.transactions.map((tx) => {
                const isInflow = tx.amount < 0;
                const amountFmt = formatAmountWithConversion(tx.amount, displayCurrency);
                return (
                  <tr key={tx.id} className="hover:bg-[#e2f6d5]/30 dark:hover:bg-white/5">
                    <td className="tabular-nums whitespace-nowrap px-4 py-2.5 text-[#454745] dark:text-[#a6aca3]">
                      {formatDateBR(tx.date)}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-[#0e0f0c] dark:text-white">
                      {tx.description}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-[#454745] dark:text-[#a6aca3]">
                      {tx.accountName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-[#454745] dark:text-[#a6aca3]">
                      {tx.categoryLabel}
                    </td>
                    <td
                      className={`tabular-nums whitespace-nowrap px-4 py-2.5 text-right font-semibold ${
                        isInflow
                          ? 'text-[#054d28] dark:text-[#9fe870]'
                          : 'text-[#0e0f0c] dark:text-white'
                      }`}
                    >
                      <span>{amountFmt.primary}</span>
                      {amountFmt.converted && (
                        <span className="block text-[11px] font-medium text-[#454745] dark:text-[#a6aca3]">
                          {amountFmt.converted}
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          tx.pending
                            ? 'bg-[#ffd11a]/30 text-[#163300] dark:bg-[#ffd11a]/20 dark:text-[#ffd11a]'
                            : 'bg-[#e2f6d5] text-[#054d28] dark:bg-[#9fe870]/20 dark:text-[#9fe870]'
                        }`}
                      >
                        {tx.pending ? 'Pendente' : 'Confirmada'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {attachment.footnote && (
          <p className="text-[11px] text-[#454745] dark:text-[#a6aca3]">{attachment.footnote}</p>
        )}
      </div>
    );
  }

  if (attachment.type === 'category-chart') {
    const maxVal = Math.max(...attachment.items.map((i) => i.total), 1);
    const totalFmt = formatAmountWithConversion(attachment.totalOutflow, displayCurrency);
    return (
      <div className="rounded-[24px] bg-white p-4 shadow-[0_0_0_1px_rgba(14,15,12,0.12)] dark:bg-[#121511] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.12)] space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wide text-[#454745] dark:text-[#a6aca3]">
              {attachment.title}
            </h4>
            {attachment.subtitle && (
              <p className="text-[11px] text-[#868685]">{attachment.subtitle}</p>
            )}
          </div>
          <span className="tabular-nums text-xs font-bold text-[#163300] dark:text-[#9fe870]">
            Total saídas: {totalFmt.primary}
            {totalFmt.converted ? ` (${totalFmt.converted})` : ''}
          </span>
        </div>

        <div className="space-y-3">
          {attachment.items.map((item, idx) => {
            const widthPct = Math.max(4, Math.round((item.total / maxVal) * 100));
            const itemFmt = formatAmountWithConversion(item.total, displayCurrency);
            const isTop = idx === 0;
            return (
              <div key={item.key} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#0e0f0c] dark:text-white">
                    {item.label}{' '}
                    <span className="font-normal text-[#868685]">({item.count} reg.)</span>
                  </span>
                  <span className="tabular-nums font-semibold text-[#163300] dark:text-[#9fe870]">
                    {itemFmt.primary}
                    {itemFmt.converted ? ` (${itemFmt.converted})` : ''}{' '}
                    <span className="font-normal text-[#868685]">
                      ({item.percentage.toFixed(1)}%)
                    </span>
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#e8ebe6] dark:bg-white/10">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isTop
                        ? 'bg-[#163300] dark:bg-[#9fe870]'
                        : 'bg-[#054d28]/75 dark:bg-[#9fe870]/65'
                    }`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Callout
  const isWarning = attachment.variant === 'warning';
  return (
    <div
      className={`flex items-start gap-2.5 rounded-[20px] p-3.5 text-xs ${
        isWarning
          ? 'bg-[#ffd11a]/20 text-[#0e0f0c] shadow-[0_0_0_1px_rgba(22,51,0,0.18)] dark:bg-[#ffd11a]/15 dark:text-white dark:shadow-[0_0_0_1px_rgba(255,209,26,0.3)]'
          : 'bg-[#38c8ff]/[0.10] text-[#0e0f0c] shadow-[0_0_0_1px_rgba(14,15,12,0.12)] dark:bg-[#38c8ff]/12 dark:text-white dark:shadow-[0_0_0_1px_rgba(56,200,255,0.28)]'
      }`}
    >
      {isWarning ? (
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#163300] dark:text-[#ffd11a]" />
      ) : (
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#163300] dark:text-[#7cdbff]" />
      )}
      <div>
        <p className="font-semibold text-[#0e0f0c] dark:text-white">{attachment.title}</p>
        <p className="mt-0.5 leading-relaxed text-[#454745] dark:text-[#b5bab2]">
          {attachment.text}
        </p>
      </div>
    </div>
  );
}

export function MessageBubble({
  message,
  onSelectSuggestion,
  isLatest,
  displayCurrency,
}: MessageBubbleProps) {
  const [showTrace, setShowTrace] = useState(false);
  const rateNote = getDeclaredRateNote(displayCurrency);

  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-[24px] rounded-br-md bg-[#163300] px-4 py-3 text-sm font-medium text-white dark:bg-[#9fe870] dark:text-[#163300] sm:max-w-[70%]">
          <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3">
      <div className="mt-1 hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#9fe870] text-xs font-black text-[#163300] sm:flex">
        C
      </div>

      <div className="min-w-0 flex-1 space-y-3 rounded-[28px] rounded-tl-md bg-white p-5 shadow-[0_0_0_1px_rgba(14,15,12,0.12)] dark:bg-[#181c17] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.12)]">
        <div className="space-y-1 text-sm font-medium text-[#0e0f0c] dark:text-[#f4f7f2]">
          {renderFormattedParagraphs(message.content)}
        </div>

        {message.attachments && message.attachments.length > 0 && (
          <div className="space-y-3 pt-1">
            {(() => {
              const chartIdx = message.attachments.findIndex(
                (a) => a.type === 'category-chart'
              );
              const tableIdx = message.attachments.findIndex(
                (a) => a.type === 'transactions-table'
              );
              const hasSideBySide = chartIdx !== -1 && tableIdx !== -1;

              if (!hasSideBySide) {
                return message.attachments.map((att, idx) => (
                  <AttachmentView
                    key={idx}
                    attachment={att}
                    displayCurrency={displayCurrency}
                  />
                ));
              }

              const beforeAttachments = message.attachments.filter(
                (_, idx) =>
                  idx !== chartIdx &&
                  idx !== tableIdx &&
                  idx < Math.min(chartIdx, tableIdx)
              );
              const afterAttachments = message.attachments.filter(
                (_, idx) =>
                  idx !== chartIdx &&
                  idx !== tableIdx &&
                  idx > Math.min(chartIdx, tableIdx)
              );

              return (
                <>
                  {beforeAttachments.map((att, idx) => (
                    <AttachmentView
                      key={`before_${idx}`}
                      attachment={att}
                      displayCurrency={displayCurrency}
                    />
                  ))}
                  <div className="grid grid-cols-1 items-start gap-3.5 xl:grid-cols-2">
                    <AttachmentView
                      attachment={message.attachments[chartIdx]}
                      displayCurrency={displayCurrency}
                    />
                    <AttachmentView
                      attachment={message.attachments[tableIdx]}
                      displayCurrency={displayCurrency}
                    />
                  </div>
                  {afterAttachments.map((att, idx) => (
                    <AttachmentView
                      key={`after_${idx}`}
                      attachment={att}
                      displayCurrency={displayCurrency}
                    />
                  ))}
                </>
              );
            })()}
            {rateNote && (
              <p className="text-[11px] font-medium text-[#454745] dark:text-[#a6aca3]">
                {rateNote}
              </p>
            )}
          </div>
        )}

        {isLatest && message.suggestions && message.suggestions.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {message.suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => onSelectSuggestion(suggestion)}
                className="rounded-full bg-[#163300]/[0.08] px-3.5 py-1.5 text-xs font-semibold text-[#0e0f0c] transition hover:scale-105 hover:bg-[#9fe870] hover:text-[#163300] active:scale-95 dark:bg-white/10 dark:text-[#f4f7f2] dark:hover:bg-[#9fe870] dark:hover:text-[#163300]"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}

        {message.traceability && (
          <div className="border-t border-[#0e0f0c]/10 pt-2.5 dark:border-white/10">
            <button
              type="button"
              onClick={() => setShowTrace((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-semibold text-[#454745] transition hover:bg-[#e8ebe6] hover:text-[#0e0f0c] dark:text-[#a6aca3] dark:hover:bg-white/10 dark:hover:text-white"
            >
              <Terminal className="h-3.5 w-3.5 text-[#163300] dark:text-[#9fe870]" />
              <span>Agent Harness · Observação & MCP</span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  message.traceability.status === 'success'
                    ? 'bg-[#e2f6d5] text-[#054d28] dark:bg-[#9fe870]/20 dark:text-[#9fe870]'
                    : 'bg-[#ffd11a]/30 text-[#163300] dark:bg-[#ffd11a]/20 dark:text-[#ffd11a]'
                }`}
              >
                {message.traceability.status === 'success' ? (
                  <CheckCircle2 className="h-3 w-3" />
                ) : (
                  <AlertTriangle className="h-3 w-3" />
                )}
                {message.traceability.status}
              </span>
              {showTrace ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            {showTrace && (
              <div className="mt-2 rounded-[16px] bg-[#e8ebe6]/65 p-3 text-[11px] text-[#454745] dark:bg-[#121511] dark:text-[#a6aca3] space-y-1">
                <p>
                  <strong className="text-[#0e0f0c] dark:text-white">Tool:</strong>{' '}
                  <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#163300] dark:bg-[#1b1f1a] dark:text-[#9fe870]">
                    {message.traceability.toolName}
                  </code>
                </p>
                <p>
                  <strong className="text-[#0e0f0c] dark:text-white">Resumo:</strong>{' '}
                  {message.traceability.summary}
                </p>
                <p>
                  <strong className="text-[#0e0f0c] dark:text-white">Endpoints:</strong>{' '}
                  {message.traceability.endpoints.join(' · ')}
                </p>
                <p>
                  <strong className="text-[#0e0f0c] dark:text-white">Período:</strong>{' '}
                  {message.traceability.period}
                </p>
                <p>
                  <strong className="text-[#0e0f0c] dark:text-white">Registros:</strong>{' '}
                  {message.traceability.recordsAnalyzed}
                </p>
                <p>
                  <strong className="text-[#0e0f0c] dark:text-white">Convenção:</strong>{' '}
                  {message.traceability.signConvention}
                </p>
                <p>
                  <strong className="text-[#0e0f0c] dark:text-white">Origem:</strong>{' '}
                  {message.traceability.dataOrigin}
                </p>
                {message.traceability.recoveryHint && (
                  <p className="pt-1 font-medium text-[#163300] dark:text-[#9fe870]">
                    <strong>Recuperação:</strong> {message.traceability.recoveryHint}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
