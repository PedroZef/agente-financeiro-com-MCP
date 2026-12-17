import { useEffect, useRef, useState } from 'react';
import { ArchitectureModal } from './components/ArchitectureModal';
import { ChatHeader } from './components/ChatHeader';
import { ChatInput } from './components/ChatInput';
import { MessageBubble } from './components/MessageBubble';
import { Sidebar } from './components/Sidebar';
import { SANDBOX_DATASET } from './data/sandboxDataset';
import { DEFAULT_SUGGESTIONS, processUserQuery } from './engine/financialEngine';
import { defaultFinancialProvider } from './services/financialDataService';
import { ChatMessage, ConversationSession, FinancialDataset } from './types/finance';
import { DisplayCurrency } from './utils/formatters';

const STORAGE_KEY = 'rotaclara_sessions_v1';
const THEME_STORAGE_KEY = 'rotaclara_theme';

function loadInitialDarkMode(): boolean {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  } catch {
    return false;
  }
}

function createInitialSession(): ConversationSession {
  const now = new Date().toISOString();
  const welcomeMessage: ChatMessage = {
    id: `msg_${Date.now()}`,
    role: 'assistant',
    timestamp: now,
    content:
      'Olá! Sou a **Clara**, da **RotaClara**. O que você quer entender sobre suas finanças antes de fechar sua viagem?\n\nEstou conectada à base demonstrativa da **Plaid Sandbox** (14 contas e 48 transações fictícias de 28/06/2026 a 25/09/2026).',
    suggestions: DEFAULT_SUGGESTIONS,
  };

  return {
    id: `session_${Date.now()}`,
    title: 'Nova consulta de viagem',
    createdAt: now,
    messages: [welcomeMessage],
  };
}

function loadSessions(): ConversationSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [createInitialSession()];
    const parsed = JSON.parse(raw) as ConversationSession[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // fallback silently
  }
  return [createInitialSession()];
}

export function App() {
  const [dataset, setDataset] = useState<FinancialDataset>(SANDBOX_DATASET);
  const [sessions, setSessions] = useState<ConversationSession[]>(loadSessions);
  const [activeSessionId, setActiveSessionId] = useState<string>(
    () => loadSessions()[0].id
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isArchModalOpen, setIsArchModalOpen] = useState(false);
  const [displayCurrency, setDisplayCurrency] = useState<DisplayCurrency>('BRL');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(loadInitialDarkMode);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDarkMode ? 'dark' : 'light');
    } catch {
      // Ignora erro de quota do localStorage
    }
  }, [isDarkMode]);

  useEffect(() => {
    defaultFinancialProvider
      .getDataset()
      .then(setDataset)
      .catch(() => {
        // Mantém dataset local demonstrativo em caso de fallback
      });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
    } catch {
      // Ignora erro de quota do localStorage
    }
  }, [sessions]);

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) ?? sessions[0];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession.messages.length, isLoading]);

  const handleSendMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user_${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };

    const currentId = activeSession.id;
    setSessions((prev) =>
      prev.map((session) => {
        if (session.id !== currentId) return session;
        const isFirstUserMsg = !session.messages.some((m) => m.role === 'user');
        return {
          ...session,
          title: isFirstUserMsg
            ? trimmed.slice(0, 34) + (trimmed.length > 34 ? '…' : '')
            : session.title,
          messages: [...session.messages, userMsg],
        };
      })
    );

    setIsLoading(true);
    window.setTimeout(() => {
      const response = processUserQuery(trimmed, dataset);

      setSessions((prev) =>
        prev.map((session) => {
          if (session.id !== currentId) return session;
          const askedSet = new Set(
            session.messages
              .filter((m) => m.role === 'user')
              .map((m) => m.content.trim().toLowerCase())
          );
          const uniqueSuggestions = Array.from(
            new Set(response.suggestions)
          ).filter((s) => !askedSet.has(s.trim().toLowerCase()));

          const assistantMsg: ChatMessage = {
            id: `assistant_${Date.now()}`,
            role: 'assistant',
            content: response.content,
            timestamp: new Date().toISOString(),
            attachments: response.attachments,
            suggestions: uniqueSuggestions,
            traceability: response.traceability,
          };

          return { ...session, messages: [...session.messages, assistantMsg] };
        })
      );
      setIsLoading(false);
    }, 220);
  };

  const handleNewSession = () => {
    const fresh = createInitialSession();
    setSessions((prev) => [fresh, ...prev]);
    setActiveSessionId(fresh.id);
  };

  const handleClearHistory = () => {
    const fresh = createInitialSession();
    setSessions([fresh]);
    setActiveSessionId(fresh.id);
  };

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#f7f9f6] transition-colors duration-200 dark:bg-[#0e0f0c]">
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        sessions={sessions}
        activeSessionId={activeSession.id}
        onSelectSession={setActiveSessionId}
        onNewSession={handleNewSession}
        onClearHistory={handleClearHistory}
        onQuickQuery={handleSendMessage}
        accounts={dataset.accounts}
        displayCurrency={displayCurrency}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <ChatHeader
          onOpenSidebar={() => setIsSidebarOpen(true)}
          onOpenArchitecture={() => setIsArchModalOpen(true)}
          displayCurrency={displayCurrency}
          onChangeCurrency={setDisplayCurrency}
          isDarkMode={isDarkMode}
          onToggleDarkMode={() => setIsDarkMode((prev) => !prev)}
        />

        <main className="flex-1 overflow-y-auto px-3 py-4 sm:px-6 sm:py-6">
          <div className="mx-auto max-w-4xl space-y-4">
            {activeSession.messages.map((message, index) => (
              <MessageBubble
                key={message.id}
                message={message}
                onSelectSuggestion={handleSendMessage}
                isLatest={index === activeSession.messages.length - 1}
                displayCurrency={displayCurrency}
              />
            ))}

            {isLoading && (
              <div className="flex items-center gap-2 text-xs font-medium text-[#454745] dark:text-[#b5bab2] pl-11">
                <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-[#163300] dark:bg-[#9fe870]" />
                <span>Clara está consultando os dados fictícios...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </main>

        <ChatInput
          onSend={handleSendMessage}
          isLoading={isLoading}
        />
      </div>

      <ArchitectureModal
        isOpen={isArchModalOpen}
        onClose={() => setIsArchModalOpen(false)}
      />
    </div>
  );
}

export default App;
