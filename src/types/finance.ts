export type AccountCategory = 'depository' | 'investment' | 'credit' | 'loan';

export interface Account {
  id: string;
  name: string;
  displayType: string;
  category: AccountCategory;
  currentBalance: number;
  availableBalance: number | null;
  currency: 'USD';
}

export type TransactionCategoryKey =
  | 'TRANSFER_OUT'
  | 'LOAN_PAYMENTS'
  | 'FOOD_AND_DRINK'
  | 'TRANSPORTATION'
  | 'RENT_AND_UTILITIES'
  | 'TRAVEL'
  | 'GENERAL_MERCHANDISE'
  | 'PERSONAL_CARE'
  | 'INCOME';

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  description: string;
  amount: number; // Plaid convention: positive = outflow, negative = inflow
  accountId: string;
  accountName: string;
  categoryKey: TransactionCategoryKey;
  categoryLabel: string;
  pending: boolean;
  currency: 'USD';
}

export interface FinancialDataset {
  mode: 'local-demo' | 'plaid-sandbox';
  institution: string;
  referenceDate: string;
  periodStart: string;
  periodEnd: string;
  accounts: Account[];
  transactions: Transaction[];
}

export interface SummaryCardItem {
  label: string;
  value: string;
  rawUsdValue?: number;
  helper: string;
  tone: 'positive' | 'debt' | 'credit' | 'neutral';
}

export interface CategoryBarItem {
  key: string;
  label: string;
  total: number;
  count: number;
  percentage: number;
}

export type AgentToolName =
  | 'plaid_get_accounts'
  | 'plaid_get_transactions'
  | 'plaid_summarize_patterns'
  | 'travel_budget_simulator'
  | 'currency_reference_converter'
  | 'write_operation_guard'
  | 'scope_guard';

export type ObservationStatus = 'success' | 'warning' | 'error';

export interface TraceabilityInfo {
  toolName: AgentToolName;
  status: ObservationStatus;
  summary: string;
  recoveryHint?: string;
  endpoints: string[];
  period: string;
  recordsAnalyzed: string;
  signConvention: string;
  dataOrigin: string;
}

export type ChatAttachment =
  | {
      type: 'summary-cards';
      title: string;
      items: SummaryCardItem[];
    }
  | {
      type: 'accounts-table';
      title: string;
      accounts: Account[];
    }
  | {
      type: 'transactions-table';
      title: string;
      transactions: Transaction[];
      footnote?: string;
    }
  | {
      type: 'category-chart';
      title: string;
      subtitle?: string;
      items: CategoryBarItem[];
      totalOutflow: number;
    }
  | {
      type: 'callout';
      variant: 'info' | 'warning';
      title: string;
      text: string;
    };

export interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  content: string;
  timestamp: string;
  attachments?: ChatAttachment[];
  suggestions?: string[];
  traceability?: TraceabilityInfo;
}

export interface ConversationSession {
  id: string;
  title: string;
  createdAt: string;
  messages: ChatMessage[];
}
