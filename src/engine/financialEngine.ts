import {
  Account,
  AgentToolName,
  CategoryBarItem,
  ChatAttachment,
  FinancialDataset,
  ObservationStatus,
  TraceabilityInfo,
  Transaction,
  TransactionCategoryKey,
} from '../types/finance';
import {
  CURRENCY_CONFIG,
  formatCurrency,
  formatDateBR,
  formatUSD,
  roundCents,
} from '../utils/formatters';

export interface AccountBuckets {
  immediateCashAvailable: number; // Checking + Saving available
  totalDepositoryAvailable: number; // All depository with informed availableBalance
  totalDepositoryCurrent: number;
  totalInvestments: number;
  totalCreditCardDebt: number;
  totalLoanDebt: number;
  totalCreditLimitAvailable: number; // Business Credit Card + HELOC available
}

export interface TransactionSummary {
  totalCount: number;
  confirmedCount: number;
  pendingCount: number;
  confirmedOutflows: number;
  confirmedInflows: number;
  pendingOutflows: number;
  pendingInflows: number;
  categories: CategoryBarItem[];
}

export interface TransactionFilter {
  categoryKey?: TransactionCategoryKey;
  accountId?: string;
  dateFrom?: string;
  dateTo?: string;
  searchTerm?: string;
}

export interface EngineResponse {
  content: string;
  attachments: ChatAttachment[];
  suggestions: string[];
  traceability: TraceabilityInfo;
}

export const DEFAULT_SUGGESTIONS: string[] = [
  'Mostrar minhas contas',
  'Consultar meus saldos',
  'Ver minhas últimas transações',
  'Quanto gastei com alimentação?',
  'Resumir minhas movimentações',
  'Simular viagem para Lisboa (US$ 1.500,00)',
];

const CATEGORY_KEYWORDS: Array<{
  key: TransactionCategoryKey;
  label: string;
  patterns: RegExp[];
}> = [
  {
    key: 'FOOD_AND_DRINK',
    label: 'Alimentação e bebidas',
    patterns: [/alimenta/i, /comida/i, /restaurante/i, /\bkfc\b/i, /caf[eé]/i, /food/i],
  },
  {
    key: 'TRAVEL',
    label: 'Viagens',
    patterns: [/viag/i, /passagem/i, /a[eé]rea/i, /travel/i, /tectra/i],
  },
  {
    key: 'TRANSPORTATION',
    label: 'Transporte',
    patterns: [/transport/i, /\buber\b/i, /bicicleta/i, /madison/i, /locadora/i],
  },
  {
    key: 'TRANSFER_OUT',
    label: 'Transferências de saída',
    patterns: [/transfer[eê]ncia/i, /transfer/i],
  },
  {
    key: 'LOAN_PAYMENTS',
    label: 'Pagamentos de empréstimos/dívidas',
    patterns: [/empr[eé]stimo/i, /pagamento de d[ií]vida/i, /hipoteca/i, /loan/i],
  },
  {
    key: 'RENT_AND_UTILITIES',
    label: 'Aluguel e contas',
    patterns: [/aluguel/i, /moradia/i, /rent/i],
  },
  {
    key: 'GENERAL_MERCHANDISE',
    label: 'Mercadorias em geral',
    patterns: [/mercadoria/i, /compras/i, /eletr[oô]nico/i, /livraria/i],
  },
  {
    key: 'PERSONAL_CARE',
    label: 'Cuidados pessoais',
    patterns: [/cuidados pessoais/i, /farm[aá]cia/i, /barbearia/i, /personal/i],
  },
  {
    key: 'INCOME',
    label: 'Entradas / créditos',
    patterns: [/entrada/i, /receita/i, /cr[eé]dito recebido/i, /estorno/i, /reembolso/i],
  },
];

export function computeAccountBuckets(accounts: Account[]): AccountBuckets {
  let immediateCashAvailable = 0;
  let totalDepositoryAvailable = 0;
  let totalDepositoryCurrent = 0;
  let totalInvestments = 0;
  let totalCreditCardDebt = 0;
  let totalLoanDebt = 0;
  let totalCreditLimitAvailable = 0;

  for (const acc of accounts) {
    if (acc.category === 'depository') {
      totalDepositoryCurrent = roundCents(totalDepositoryCurrent + acc.currentBalance);
      if (acc.availableBalance !== null) {
        totalDepositoryAvailable = roundCents(totalDepositoryAvailable + acc.availableBalance);
        if (acc.name === 'Checking' || acc.name === 'Saving') {
          immediateCashAvailable = roundCents(immediateCashAvailable + acc.availableBalance);
        }
      }
    } else if (acc.category === 'investment') {
      totalInvestments = roundCents(totalInvestments + acc.currentBalance);
    } else if (acc.category === 'credit') {
      totalCreditCardDebt = roundCents(totalCreditCardDebt + acc.currentBalance);
      if (acc.availableBalance !== null) {
        totalCreditLimitAvailable = roundCents(totalCreditLimitAvailable + acc.availableBalance);
      }
    } else if (acc.category === 'loan') {
      totalLoanDebt = roundCents(totalLoanDebt + acc.currentBalance);
      if (acc.availableBalance !== null) {
        totalCreditLimitAvailable = roundCents(totalCreditLimitAvailable + acc.availableBalance);
      }
    }
  }

  return {
    immediateCashAvailable,
    totalDepositoryAvailable,
    totalDepositoryCurrent,
    totalInvestments,
    totalCreditCardDebt,
    totalLoanDebt,
    totalCreditLimitAvailable,
  };
}

export function filterTransactions(
  transactions: Transaction[],
  filter: TransactionFilter
): Transaction[] {
  return transactions.filter((tx) => {
    if (filter.categoryKey && tx.categoryKey !== filter.categoryKey) {
      return false;
    }
    if (filter.accountId && tx.accountId !== filter.accountId) {
      return false;
    }
    if (filter.dateFrom && tx.date < filter.dateFrom) {
      return false;
    }
    if (filter.dateTo && tx.date > filter.dateTo) {
      return false;
    }
    if (filter.searchTerm) {
      const term = filter.searchTerm.toLowerCase();
      if (!tx.description.toLowerCase().includes(term)) {
        return false;
      }
    }
    return true;
  });
}

export function summarizeTransactions(transactions: Transaction[]): TransactionSummary {
  let confirmedCount = 0;
  let pendingCount = 0;
  let confirmedOutflows = 0;
  let confirmedInflows = 0;
  let pendingOutflows = 0;
  let pendingInflows = 0;

  const categoryMap = new Map<string, { label: string; total: number; count: number }>();

  for (const tx of transactions) {
    if (tx.pending) {
      pendingCount += 1;
      if (tx.amount >= 0) {
        pendingOutflows = roundCents(pendingOutflows + tx.amount);
      } else {
        pendingInflows = roundCents(pendingInflows + Math.abs(tx.amount));
      }
      continue;
    }

    confirmedCount += 1;
    if (tx.amount >= 0) {
      confirmedOutflows = roundCents(confirmedOutflows + tx.amount);
      const existing = categoryMap.get(tx.categoryKey);
      if (existing) {
        existing.total = roundCents(existing.total + tx.amount);
        existing.count += 1;
      } else {
        categoryMap.set(tx.categoryKey, {
          label: tx.categoryLabel,
          total: tx.amount,
          count: 1,
        });
      }
    } else {
      confirmedInflows = roundCents(confirmedInflows + Math.abs(tx.amount));
    }
  }

  const categories: CategoryBarItem[] = Array.from(categoryMap.entries())
    .map(([key, data]) => ({
      key,
      label: data.label,
      total: data.total,
      count: data.count,
      percentage:
        confirmedOutflows > 0
          ? roundCents((data.total / confirmedOutflows) * 100)
          : 0,
    }))
    .sort((a, b) => b.total - a.total);

  return {
    totalCount: transactions.length,
    confirmedCount,
    pendingCount,
    confirmedOutflows,
    confirmedInflows,
    pendingOutflows,
    pendingInflows,
    categories,
  };
}

function detectPeriodFilter(query: string, dataset: FinancialDataset): {
  dateFrom?: string;
  dateTo?: string;
  label: string;
} {
  const lower = query.toLowerCase();
  if (/setembro|\bset\b|09\/2026/.test(lower)) {
    return { dateFrom: '2026-09-01', dateTo: '2026-09-25', label: 'Setembro/2026 (01/09 a 25/09/2026)' };
  }
  if (/agosto|\bago\b|08\/2026/.test(lower)) {
    return { dateFrom: '2026-08-01', dateTo: '2026-08-31', label: 'Agosto/2026 (01/08 a 31/08/2026)' };
  }
  if (/julho|\bjul\b|07\/2026/.test(lower)) {
    return { dateFrom: '2026-07-01', dateTo: '2026-07-31', label: 'Julho/2026 (01/07 a 31/07/2026)' };
  }
  if (/junho|\bjun\b|06\/2026/.test(lower)) {
    return { dateFrom: '2026-06-28', dateTo: '2026-06-30', label: 'Junho/2026 (28/06 a 30/06/2026)' };
  }
  if (/30 dias|último mês|ultimo mes/.test(lower)) {
    return { dateFrom: '2026-08-27', dateTo: '2026-09-25', label: 'Últimos 30 dias (27/08 a 25/09/2026)' };
  }
  if (/60 dias/.test(lower)) {
    return { dateFrom: '2026-07-28', dateTo: '2026-09-25', label: 'Últimos 60 dias (28/07 a 25/09/2026)' };
  }
  return {
    label: `${formatDateBR(dataset.periodStart)} a ${formatDateBR(dataset.periodEnd)} (90 dias inclusivos)`,
  };
}

function detectAccountFilter(query: string, accounts: Account[]): Account | undefined {
  const lower = query.toLowerCase();
  const aliases: Array<{ match: RegExp; name: string }> = [
    { match: /business credit|cart[aã]o empresarial/i, name: 'Business Credit Card' },
    { match: /credit card|cart[aã]o de cr[eé]dito|\bcart[aã]o\b/i, name: 'Credit Card' },
    { match: /checking|conta corrente|\bcorrente\b/i, name: 'Checking' },
    { match: /saving|poupan[cç]a/i, name: 'Saving' },
    { match: /money market|mercado monet[aá]rio/i, name: 'Money Market' },
    { match: /cash management|gest[aã]o de caixa/i, name: 'Cash Management' },
    { match: /\bhsa\b|sa[uú]de/i, name: 'HSA' },
    { match: /home equity|heloc/i, name: 'Home Equity Line of Credit' },
    { match: /auto loan|ve[ií]culo/i, name: 'Auto Loan' },
    { match: /student loan|estudantil/i, name: 'Student Loan' },
    { match: /mortgage|imobili[aá]rio/i, name: 'Mortgage' },
    { match: /\b401k\b/i, name: '401k' },
    { match: /\bira\b/i, name: 'IRA' },
    { match: /\bcd\b|dep[oó]sito a prazo/i, name: 'CD' },
  ];

  for (const alias of aliases) {
    if (alias.match.test(lower)) {
      return accounts.find((a) => a.name === alias.name);
    }
  }
  return undefined;
}

function detectCategoryFilter(query: string) {
  for (const item of CATEGORY_KEYWORDS) {
    if (item.patterns.some((re) => re.test(query))) {
      return item;
    }
  }
  return undefined;
}

function buildTraceability(
  params: {
    toolName: AgentToolName;
    status: ObservationStatus;
    summary: string;
    recoveryHint?: string;
    endpoints: string[];
    period: string;
    recordsAnalyzed: string;
  },
  dataset: FinancialDataset
): TraceabilityInfo {
  return {
    toolName: params.toolName,
    status: params.status,
    summary: params.summary,
    recoveryHint: params.recoveryHint,
    endpoints: params.endpoints,
    period: params.period,
    recordsAnalyzed: params.recordsAnalyzed,
    signConvention: 'Plaid: valor positivo = saída; valor negativo = entrada.',
    dataOrigin:
      dataset.mode === 'local-demo'
        ? 'Demonstração local · Dados fictícios da Plaid Sandbox (sem credenciais no navegador)'
        : 'Plaid Sandbox via Backend',
  };
}

function extractTripCost(query: string): number {
  const match = query.match(/(?:US\$|\$|USD)?\s*(\d{1,3}(?:[.\s]\d{3})*(?:,\d{1,2})?|\d+(?:\.\d{1,2})?)/i);
  if (!match) return 1500.0;
  const raw = match[1].replace(/\s/g, '');
  let normalized: number;
  if (raw.includes(',') && raw.includes('.')) {
    normalized = Number(raw.replace(/\./g, '').replace(',', '.'));
  } else if (raw.includes(',')) {
    normalized = Number(raw.replace(',', '.'));
  } else {
    normalized = Number(raw);
  }
  if (!Number.isFinite(normalized) || normalized <= 0) return 1500.0;
  return roundCents(normalized);
}

function extractDestination(query: string): string | null {
  const lower = query.toLowerCase();
  if (/recife/i.test(lower)) return 'Recife';
  if (/juazeiro/i.test(lower)) return 'Juazeiro do Norte';
  if (/gramado/i.test(lower)) return 'Gramado';
  if (/lisboa/i.test(lower)) return 'Lisboa';
  if (/bariloche/i.test(lower)) return 'Bariloche';
  if (/orlando/i.test(lower)) return 'Orlando';
  if (/t[oó]quio|tokyo/i.test(lower)) return 'Tóquio';
  return null;
}

export function processUserQuery(rawQuery: string, dataset: FinancialDataset): EngineResponse {
  const query = rawQuery.trim();
  const lower = query.toLowerCase();
  const fullPeriod = `${formatDateBR(dataset.periodStart)} a ${formatDateBR(dataset.periodEnd)} (90 dias inclusivos)`;
  const buckets = computeAccountBuckets(dataset.accounts);
  const fullSummary = summarizeTransactions(dataset.transactions);

  // 1. Bloqueio explícito de operações de escrita
  if (
    /(pagar|pague|transferir|transfira|fazer pix|enviar pix|comprar passagem|reservar agora|contratar|solicitar empr[eé]stimo|pedir cart[aã]o)/i.test(
      lower
    )
  ) {
    return {
      content:
        'Eu sou uma assistente financeira **somente leitura** dentro da RotaClara. Por segurança e pela especificação desta demonstração, não realizo pagamentos, transferências, compras ou contratação de crédito.\n\nPosso, porém, consultar seus saldos, limites, dívidas e transações fictícias para ajudar você a decidir antes de fechar sua viagem.',
      attachments: [
        {
          type: 'callout',
          variant: 'warning',
          title: 'Operação de escrita bloqueada',
          text: 'Este ambiente consulta apenas leitura (GET /accounts e GET /v2/transactions na Pluggy; POST /accounts/get e POST /transactions/get na Plaid Sandbox).',
        },
      ],
      suggestions: [
        'Consultar meus saldos',
        'Simular viagem para Lisboa (US$ 1.500,00)',
        'Mostrar minhas contas',
      ],
      traceability: buildTraceability(
        {
          toolName: 'write_operation_guard',
          status: 'warning',
          summary: 'Operação de escrita bloqueada pelo contrato somente leitura.',
          recoveryHint: 'Use consultas de leitura (saldos, contas, transações ou simulação). Condição de parada: escrita não suportada.',
          endpoints: ['Nenhuma chamada executada (bloqueio de escrita)'],
          period: fullPeriod,
          recordsAnalyzed: '0 registros alterados',
        },
        dataset
      ),
    };
  }

  // 2. Explicação de por que cartão aparece como dívida
  if (/por que.*cart[aã]o.*d[ií]vida|cart[aã]o aparece como d[ií]vida|d[ií]vida no cart[aã]o/i.test(lower)) {
    return {
      content:
        'Na Plaid (e na organização de contas de crédito), o **saldo atual (`current`)** de um cartão de crédito ou empréstimo representa **quanto você deve no momento**, e não dinheiro guardado.\n\nPor isso, o `Credit Card` aparece com **US$ 410,00 de dívida** e o `Business Credit Card` com **US$ 5.020,00 de dívida** (com **US$ 4.980,00** de limite disponível). Já o campo `available` em cartões e linhas de crédito indica o limite ainda utilizável — nunca dinheiro em conta.',
      attachments: [
        {
          type: 'summary-cards',
          title: 'Separação correta: dinheiro vs. dívida vs. limite',
          items: [
            {
              label: 'Dinheiro imediato (Checking + Saving)',
              value: formatUSD(buckets.immediateCashAvailable),
              rawUsdValue: buckets.immediateCashAvailable,
              helper: 'Disponível para gasto imediato sem resgates',
              tone: 'positive',
            },
            {
              label: 'Dívida em cartões',
              value: formatUSD(buckets.totalCreditCardDebt),
              rawUsdValue: buckets.totalCreditCardDebt,
              helper: 'Credit Card + Business Credit Card',
              tone: 'debt',
            },
            {
              label: 'Limite de crédito informado',
              value: formatUSD(buckets.totalCreditLimitAvailable),
              rawUsdValue: buckets.totalCreditLimitAvailable,
              helper: 'Limite disponível (não é saldo próprio)',
              tone: 'credit',
            },
          ],
        },
      ],
      suggestions: ['Consultar meus saldos', 'Mostrar minhas contas', 'Ver minhas últimas transações'],
      traceability: buildTraceability(
        {
          toolName: 'plaid_get_accounts',
          status: 'success',
          summary: 'Explicada a semântica de dívida vs. limite em contas de cartão.',
          endpoints: ['Plaid: POST /accounts/get', 'Pluggy (referência): GET /accounts'],
          period: fullPeriod,
          recordsAnalyzed: `${dataset.accounts.length} contas analisadas`,
        },
        dataset
      ),
    };
  }

  // 3. Simulador / Análise de orçamento de viagem (cenário Agência de Viagens)
  if (/(viagem|recife|juazeiro|gramado|lisboa|bariloche|orlando|t[oó]quio|tokyo|or[cç]amento|posso viajar|roteiro|simular)/i.test(lower) && !/quanto gastei com viag/i.test(lower)) {
    const tripCost = extractTripCost(query);
    const destination = extractDestination(query);
    const destinationLabel = destination ? ` para **${destination}**` : '';
    const cardDestination = destination ? ` · ${destination}` : '';
    const immediateGap = roundCents(tripCost - buckets.immediateCashAvailable);
    const canCoverWithImmediate = buckets.immediateCashAvailable >= tripCost;
    const canCoverWithDepository = buckets.totalDepositoryAvailable >= tripCost;

    return {
      content:
        `Analisei o roteiro${destinationLabel} estimado em **${formatUSD(tripCost)}** comparando apenas com os dados fictícios disponíveis:\n\n` +
        `• **Dinheiro imediato (Checking + Saving):** ${formatUSD(buckets.immediateCashAvailable)} disponíveis (${canCoverWithImmediate ? 'cobre o roteiro sem resgates' : `faltam ${formatUSD(immediateGap)} na conta corrente/poupança`}).\n` +
        `• **Liquidez total em contas de depósito:** ${formatUSD(buckets.totalDepositoryAvailable)} disponíveis (inclui Money Market, Cash Management e HSA).\n` +
        `• **Atenção às dívidas e limites:** você já possui ${formatUSD(buckets.totalCreditCardDebt)} em dívidas de cartão. O limite informado de ${formatUSD(buckets.totalCreditLimitAvailable)} (Business Credit Card + HELOC) é crédito, não dinheiro em conta.`,
      attachments: [
        {
          type: 'summary-cards',
          title: `Raio-X para Viagem${cardDestination} · Estimativa ${formatUSD(tripCost)}`,
          items: [
            {
              label: 'Disponível imediato (Corrente + Poupança)',
              value: formatUSD(buckets.immediateCashAvailable),
              rawUsdValue: buckets.immediateCashAvailable,
              helper: canCoverWithImmediate ? 'Cobre o valor estimado' : `Diferença de ${formatUSD(immediateGap)}`,
              tone: 'positive',
            },
            {
              label: 'Depósitos totais disponíveis',
              value: formatUSD(buckets.totalDepositoryAvailable),
              rawUsdValue: buckets.totalDepositoryAvailable,
              helper: canCoverWithDepository ? 'Inclui Money Market, Cash Mgmt e HSA' : 'Abaixo da meta',
              tone: 'positive',
            },
            {
              label: 'Dívida atual em cartões',
              value: formatUSD(buckets.totalCreditCardDebt),
              rawUsdValue: buckets.totalCreditCardDebt,
              helper: 'Saldo devedor existente',
              tone: 'debt',
            },
            {
              label: 'Limite de crédito informado',
              value: formatUSD(buckets.totalCreditLimitAvailable),
              rawUsdValue: buckets.totalCreditLimitAvailable,
              helper: 'Business Card + HELOC (não é saldo)',
              tone: 'credit',
            },
          ],
        },
        {
          type: 'callout',
          variant: 'info',
          title: 'Nota de transparência financeira',
          text: 'A HSA (US$ 6.009,00) é uma conta voltada a despesas de saúde. Considere usar apenas reservas livres antes de comprometer limite de crédito.',
        },
      ],
      suggestions: [
        'Quanto gastei com viagens?',
        'Consultar meus saldos',
        'Resumir minhas movimentações',
      ],
      traceability: buildTraceability(
        {
          toolName: 'travel_budget_simulator',
          status: 'success',
          summary: `Orçamento de ${formatUSD(tripCost)} comparado às 14 contas disponíveis.`,
          endpoints: ['Plaid: POST /accounts/get', 'Plaid: POST /transactions/get'],
          period: fullPeriod,
          recordsAnalyzed: `${dataset.accounts.length} contas e ${fullSummary.confirmedCount} transações confirmadas`,
        },
        dataset
      ),
    };
  }

  // 4. Listar todas as contas
  if (/(mostrar.*contas|listar.*contas|quais contas|minhas contas|todas as contas)/i.test(lower)) {
    return {
      content: `Encontrei **${dataset.accounts.length} contas fictícias** vinculadas ao Item de teste em **${dataset.institution}**.\n\nOs valores preservam a moeda original (**USD**). Campos ausentes na API aparecem como **"Não informado"**.`,
      attachments: [
        {
          type: 'accounts-table',
          title: `Contas retornadas (${dataset.accounts.length} registros)`,
          accounts: dataset.accounts,
        },
        {
          type: 'callout',
          variant: 'warning',
          title: 'Como ler esta tabela',
          text: 'Em cartões e empréstimos, o saldo atual representa dívida. O valor disponível pode representar limite de crédito, não dinheiro depositado. Não some as 14 linhas como patrimônio.',
        },
      ],
      suggestions: [
        'Consultar meus saldos',
        'Ver minhas últimas transações',
        'Simular viagem para Lisboa (US$ 1.500,00)',
      ],
      traceability: buildTraceability(
        {
          toolName: 'plaid_get_accounts',
          status: 'success',
          summary: `${dataset.accounts.length} contas listadas com moeda USD preservada.`,
          endpoints: ['Plaid: POST /accounts/get', 'Pluggy (referência): GET /accounts?itemId=...'],
          period: fullPeriod,
          recordsAnalyzed: `${dataset.accounts.length} contas retornadas`,
        },
        dataset
      ),
    };
  }

  // 5. Consultar saldos (separando disponível, investimentos, dívidas e limites)
  if (
    /(meu saldo|meus saldos|consultar.*saldo|quanto tenho|d[ií]vidas|limites)/i.test(lower) &&
    !/transa[cç][õo]es/i.test(lower) &&
    !/(converter|convers[aã]o|c[aâ]mbio|em reais|\bbrl\b|\beur\b|\beuro\b|\blibras?\b|\bgbp\b|outras moedas)/i.test(lower)
  ) {
    return {
      content:
        'Aqui está a separação exata entre **dinheiro disponível**, **investimentos/aposentadoria**, **dívidas** e **limites de crédito** nas 14 contas consultadas.\n\nNão somamos tudo em um único número porque saldo de cartão e empréstimo representa **dívida**, e limite disponível não é dinheiro depositado.',
      attachments: [
        {
          type: 'summary-cards',
          title: 'Visão consolidada por natureza da conta (USD)',
          items: [
            {
              label: 'Dinheiro disponível imediato',
              value: formatUSD(buckets.immediateCashAvailable),
              rawUsdValue: buckets.immediateCashAvailable,
              helper: 'Checking (US$ 100,00) + Saving (US$ 200,00)',
              tone: 'positive',
            },
            {
              label: 'Total disponível em depósitos',
              value: formatUSD(buckets.totalDepositoryAvailable),
              rawUsdValue: buckets.totalDepositoryAvailable,
              helper: 'Inclui Money Market, Cash Mgmt e HSA (CD sem disponível informado)',
              tone: 'positive',
            },
            {
              label: 'Investimentos / Aposentadoria',
              value: formatUSD(buckets.totalInvestments),
              rawUsdValue: buckets.totalInvestments,
              helper: 'IRA (US$ 320,76) + 401k (US$ 23.631,98)',
              tone: 'neutral',
            },
            {
              label: 'Dívidas em cartões',
              value: formatUSD(buckets.totalCreditCardDebt),
              rawUsdValue: buckets.totalCreditCardDebt,
              helper: 'Credit Card (US$ 410,00) + Business Card (US$ 5.020,00)',
              tone: 'debt',
            },
            {
              label: 'Dívidas em empréstimos',
              value: formatUSD(buckets.totalLoanDebt),
              rawUsdValue: buckets.totalLoanDebt,
              helper: 'Student Loan + Mortgage + Auto Loan + HELOC',
              tone: 'debt',
            },
            {
              label: 'Limites de crédito disponíveis',
              value: formatUSD(buckets.totalCreditLimitAvailable),
              rawUsdValue: buckets.totalCreditLimitAvailable,
              helper: 'Business Card (US$ 4.980,00) + HELOC (US$ 47.647,50)',
              tone: 'credit',
            },
          ],
        },
      ],
      suggestions: [
        'Por que o saldo do cartão aparece como dívida?',
        'Mostrar minhas contas',
        'Simular viagem para Lisboa (US$ 1.500,00)',
      ],
      traceability: buildTraceability(
        {
          toolName: 'plaid_get_accounts',
          status: 'success',
          summary: 'Saldos separados em depósitos, investimentos, dívidas e limites.',
          endpoints: ['Plaid: POST /accounts/get', 'Pluggy (referência): GET /accounts?itemId=...'],
          period: fullPeriod,
          recordsAnalyzed: `${dataset.accounts.length} contas analisadas (snapshot sem atualização em tempo real)`,
        },
        dataset
      ),
    };
  }

  // 6. Últimas 5 transações (com gráfico de distribuição do período ao lado)
  if (/(últimas transa|ultimas transa|5 transa|cinco transa|transa[cç][õo]es recentes|recentes)/i.test(lower)) {
    const latestFive = dataset.transactions.slice(0, 5);
    return {
      content:
        `Abaixo estão as **5 transações mais recentes** ao lado da distribuição por categoria das **${fullSummary.totalCount} transações confirmadas** (${fullSummary.pendingCount} pendentes) entre ${formatDateBR(dataset.periodStart)} e ${formatDateBR(dataset.periodEnd)}.\n\n` +
        `No período completo de 90 dias, as **saídas confirmadas** somam **${formatUSD(fullSummary.confirmedOutflows)}** e as **entradas confirmadas** somam **${formatUSD(fullSummary.confirmedInflows)}**.`,
      attachments: [
        {
          type: 'category-chart',
          title: 'Saídas confirmadas por categoria',
          subtitle: 'Distribuição das 42 transações de saída (USD)',
          items: fullSummary.categories,
          totalOutflow: fullSummary.confirmedOutflows,
        },
        {
          type: 'transactions-table',
          title: '5 transações mais recentes',
          transactions: latestFive,
          footnote:
            'Na Plaid, valor positivo indica saída e valor negativo indica entrada. Todos os 5 registros acima vieram positivos e confirmados.',
        },
      ],
      suggestions: [
        'Filtrar gastos de setembro',
        'Quanto gastei com Uber?',
        'Simular viagem para Lisboa (US$ 1.500,00)',
      ],
      traceability: buildTraceability(
        {
          toolName: 'plaid_get_transactions',
          status: 'success',
          summary: `Exibidas as 5 transações mais recentes de ${fullSummary.confirmedCount} confirmadas.`,
          endpoints: ['Plaid: POST /transactions/get', 'Pluggy (referência): GET /v2/transactions'],
          period: fullPeriod,
          recordsAnalyzed: `Exibindo 5 de ${fullSummary.confirmedCount} confirmadas / ${fullSummary.pendingCount} pendentes`,
        },
        dataset
      ),
    };
  }

  // 7. Perguntas sobre Uber / estabelecimento específico
  if (/\buber\b/i.test(lower)) {
    const uberTxs = filterTransactions(dataset.transactions, { searchTerm: 'uber' });
    const uberSummary = summarizeTransactions(uberTxs);
    return {
      content:
        `Encontrei **${uberTxs.length} transações confirmadas** identificadas com **Uber**, somando **${formatUSD(uberSummary.confirmedOutflows)}** entre ${formatDateBR(dataset.periodStart)} e ${formatDateBR(dataset.periodEnd)}.\n\nIsso mostra repetição desse estabelecimento no conjunto fictício do Sandbox, sem comprovar assinatura ou hábito real.`,
      attachments: [
        {
          type: 'transactions-table',
          title: `Transações com Uber (${uberTxs.length} registros · Total ${formatUSD(uberSummary.confirmedOutflows)})`,
          transactions: uberTxs,
        },
      ],
      suggestions: [
        'Quanto gastei com transporte?',
        'Resumir minhas movimentações',
        'Ver minhas últimas transações',
      ],
      traceability: buildTraceability(
        {
          toolName: 'plaid_get_transactions',
          status: 'success',
          summary: `Encontradas ${uberTxs.length} transações Uber somando ${formatUSD(uberSummary.confirmedOutflows)}.`,
          endpoints: ['Plaid: POST /transactions/get', 'Pluggy (referência): GET /v2/transactions'],
          period: fullPeriod,
          recordsAnalyzed: `${uberTxs.length} registros filtrados de ${fullSummary.confirmedCount} confirmados`,
        },
        dataset
      ),
    };
  }

  // 8. Resumo geral e 3 padrões de gasto (p. 22) + 5 transações recentes lado a lado
  if (/(resumir|resumo|padr[õo]es|categorias|vis[aã]o geral|movimenta[cç][õo]es)/i.test(lower) && !/(setembro|agosto|julho|junho|30 dias|60 dias)/i.test(lower)) {
    const latestFive = dataset.transactions.slice(0, 5);
    return {
      content:
        `Analisei as **${fullSummary.confirmedCount} transações confirmadas** (${fullSummary.pendingCount} pendentes) entre ${formatDateBR(dataset.periodStart)} e ${formatDateBR(dataset.periodEnd)}.\n\n` +
        `**Três padrões fundamentados nos dados:**\n` +
        `1. **Transferências concentram a maior saída:** 6 registros somam **US$ 20.550,00** (\`TRANSFER_OUT\`). Transferência pode ser movimentação entre contas e não deve ser tratada automaticamente como consumo.\n` +
        `2. **Alimentação aparece com frequência:** 9 registros somam **US$ 1.548,99** no período (\`FOOD_AND_DRINK\`).\n` +
        `3. **Uber aparece repetidamente:** 6 transações identificadas com esse estabelecimento somam **US$ 35,19** dentro de Transporte.`,
      attachments: [
        {
          type: 'summary-cards',
          title: 'Totais do período (90 dias inclusivos)',
          items: [
            {
              label: 'Saídas confirmadas',
              value: formatUSD(fullSummary.confirmedOutflows),
              rawUsdValue: fullSummary.confirmedOutflows,
              helper: '42 registros de saída (inclui transferências e dívidas)',
              tone: 'debt',
            },
            {
              label: 'Entradas confirmadas',
              value: formatUSD(fullSummary.confirmedInflows),
              rawUsdValue: fullSummary.confirmedInflows,
              helper: '6 registros de entrada (valores negativos na Plaid)',
              tone: 'positive',
            },
            {
              label: 'Transações pendentes',
              value: `${fullSummary.pendingCount}`,
              helper: 'Separadas dos totais confirmados',
              tone: 'neutral',
            },
          ],
        },
        {
          type: 'category-chart',
          title: 'Saídas confirmadas por categoria',
          subtitle: 'Distribuição das 42 transações de saída (USD)',
          items: fullSummary.categories,
          totalOutflow: fullSummary.confirmedOutflows,
        },
        {
          type: 'transactions-table',
          title: '5 transações mais recentes',
          transactions: latestFive,
          footnote:
            'Recorte das 5 mais recentes dentro das 48 transações analisadas. Positivo = saída; negativo = entrada.',
        },
      ],
      suggestions: [
        'Filtrar gastos de setembro',
        'Quanto gastei com Uber?',
        'Simular viagem para Lisboa (US$ 1.500,00)',
      ],
      traceability: buildTraceability(
        {
          toolName: 'plaid_summarize_patterns',
          status: 'success',
          summary: `Resumo de ${fullSummary.confirmedCount} transações em 8 categorias e 3 padrões.`,
          endpoints: ['Plaid: POST /transactions/get', 'Pluggy (referência): GET /v2/transactions'],
          period: fullPeriod,
          recordsAnalyzed: `${fullSummary.confirmedCount} confirmadas / ${fullSummary.pendingCount} pendentes`,
        },
        dataset
      ),
    };
  }

  // 9. Filtros combinados por Categoria, Período e/ou Conta (Melhoria evolutiva)
  const matchedCategory = detectCategoryFilter(query);
  const matchedPeriod = detectPeriodFilter(query, dataset);
  const matchedAccount = detectAccountFilter(query, dataset.accounts);
  const hasExplicitFilter = Boolean(
    matchedCategory ||
      matchedAccount ||
      matchedPeriod.dateFrom ||
      /transa[cç][õo]es|gastos|gastei|extrato|filtrar/i.test(lower)
  );

  if (hasExplicitFilter) {
    const filtered = filterTransactions(dataset.transactions, {
      categoryKey: matchedCategory?.key,
      accountId: matchedAccount?.id,
      dateFrom: matchedPeriod.dateFrom,
      dateTo: matchedPeriod.dateTo,
    });
    const summary = summarizeTransactions(filtered);

    const filterLabels: string[] = [];
    if (matchedCategory) filterLabels.push(`Categoria: **${matchedCategory.label}**`);
    if (matchedAccount) filterLabels.push(`Conta: **${matchedAccount.name}**`);
    if (matchedPeriod.dateFrom) filterLabels.push(`Período: **${matchedPeriod.label}**`);

    if (filtered.length === 0) {
      return {
        content:
          `Não encontrei transações confirmadas para essa combinação (${filterLabels.join(' · ')}) dentro do recorte disponível (${fullPeriod}).`,
        attachments: [
          {
            type: 'callout',
            variant: 'info',
            title: 'Conjunto vazio para o filtro',
            text: 'Tente ampliar o período para os 90 dias completos (28/06/2026 a 25/09/2026) ou remover um dos filtros.',
          },
        ],
        suggestions: [
          'Resumir minhas movimentações',
          'Ver minhas últimas transações',
          'Mostrar minhas contas',
        ],
        traceability: buildTraceability(
          {
            toolName: 'plaid_get_transactions',
            status: 'warning',
            summary: 'Nenhum registro encontrado para os filtros informados.',
            recoveryHint: 'Amplie o período para 28/06–25/09/2026 ou remova um dos filtros. Condição de parada: conjunto vazio.',
            endpoints: ['Plaid: POST /transactions/get'],
            period: matchedPeriod.label,
            recordsAnalyzed: '0 registros encontrados',
          },
          dataset
        ),
      };
    }

    const attachments: ChatAttachment[] = [
      {
        type: 'summary-cards',
        title: `Resultado do filtro (${filtered.length} registros)`,
        items: [
          {
            label: 'Saídas confirmadas',
            value: formatUSD(summary.confirmedOutflows),
            rawUsdValue: summary.confirmedOutflows,
            helper: `${filtered.filter((t) => !t.pending && t.amount >= 0).length} transações de saída`,
            tone: 'debt',
          },
          {
            label: 'Entradas confirmadas',
            value: formatUSD(summary.confirmedInflows),
            rawUsdValue: summary.confirmedInflows,
            helper: `${filtered.filter((t) => !t.pending && t.amount < 0).length} transações de entrada`,
            tone: 'positive',
          },
          {
            label: 'Pendentes',
            value: `${summary.pendingCount}`,
            helper: 'Separadas dos confirmados',
            tone: 'neutral',
          },
        ],
      },
    ];

    if (summary.categories.length > 1) {
      attachments.push({
        type: 'category-chart',
        title: 'Distribuição por categoria no recorte',
        items: summary.categories,
        totalOutflow: summary.confirmedOutflows,
      });
    }

    attachments.push({
      type: 'transactions-table',
      title: `Transações encontradas (${filtered.length})`,
      transactions: filtered,
      footnote: 'Valores positivos representam saídas e valores negativos representam entradas.',
    });

    return {
      content: `Aqui está o resultado para ${filterLabels.length > 0 ? filterLabels.join(' · ') : 'todas as movimentações no período'} (${matchedPeriod.label}).`,
      attachments,
      suggestions: [
        'Resumir minhas movimentações',
        'Consultar meus saldos',
        'Simular viagem para Lisboa (US$ 1.500,00)',
      ],
      traceability: buildTraceability(
        {
          toolName: 'plaid_get_transactions',
          status: 'success',
          summary: `Filtro retornou ${filtered.length} transações confirmadas no recorte.`,
          endpoints: ['Plaid: POST /transactions/get', 'Pluggy (referência): GET /v2/transactions'],
          period: matchedPeriod.label,
          recordsAnalyzed: `${summary.confirmedCount} confirmadas / ${summary.pendingCount} pendentes`,
        },
        dataset
      ),
    };
  }

  // 10. Conversão declarada de moedas (USD -> BRL, EUR, GBP)
  if (/(converter|convers[aã]o|c[aâ]mbio|taxa de convers[aã]o|em reais|\bbrl\b|\beur\b|\beuro\b|\blibras?\b|\bgbp\b|outras moedas)/i.test(lower)) {
    const immediateUsd = buckets.immediateCashAvailable;
    return {
      content:
        'Os dados originais da Plaid Sandbox são retornados em **dólar americano (`USD`)**, que preservamos sempre como valor principal.\n\n' +
        'Para facilitar sua leitura na agência **RotaClara**, você pode alternar a moeda secundária no **seletor do cabeçalho** usando **taxas fixas declaradas** (não é cotação em tempo real):\n' +
        `• **Real (BRL):** 1 USD = R$ ${CURRENCY_CONFIG.BRL.rateFromUsd.toFixed(2).replace('.', ',')}\n` +
        `• **Euro (EUR):** 1 USD = € ${CURRENCY_CONFIG.EUR.rateFromUsd.toFixed(2).replace('.', ',')}\n` +
        `• **Libra (GBP):** 1 USD = £ ${CURRENCY_CONFIG.GBP.rateFromUsd.toFixed(2).replace('.', ',')}`,
      attachments: [
        {
          type: 'summary-cards',
          title: `Exemplo com seu disponível imediato (${formatUSD(immediateUsd)})`,
          items: [
            {
              label: 'Original (USD)',
              value: formatUSD(immediateUsd),
              helper: 'Checking + Saving',
              tone: 'positive',
            },
            {
              label: 'Em Real (BRL)',
              value: formatCurrency(immediateUsd, 'BRL'),
              helper: 'Taxa declarada: 1 USD = R$ 5,50',
              tone: 'neutral',
            },
            {
              label: 'Em Euro (EUR) / Libra (GBP)',
              value: `${formatCurrency(immediateUsd, 'EUR')} · ${formatCurrency(immediateUsd, 'GBP')}`,
              helper: 'Taxas declaradas: 0,92 EUR / 0,79 GBP',
              tone: 'credit',
            },
          ],
        },
      ],
      suggestions: [
        'Consultar meus saldos',
        'Simular viagem para Lisboa (US$ 1.500,00)',
        'Resumir minhas movimentações',
      ],
      traceability: buildTraceability(
        {
          toolName: 'currency_reference_converter',
          status: 'success',
          summary: 'Explicada a conversão declarada de USD para BRL, EUR e GBP.',
          endpoints: ['Conversão local com taxa fixa declarada (sem API externa de câmbio)'],
          period: fullPeriod,
          recordsAnalyzed: `${dataset.accounts.length} contas em USD preservadas`,
        },
        dataset
      ),
    };
  }

  // 11. Perguntas sem suporte (honestidade sem inventar dados)
  return {
    content:
      'Não tenho dados ou suporte para responder a essa pergunta com segurança no conjunto atual — e prefiro não inventar números.\n\nNesta demonstração (Etapa 1), consigo consultar apenas as **14 contas** e **48 transações fictícias** da Plaid Sandbox entre **28/06/2026 e 25/09/2026**, além de simular o impacto de uma viagem no seu orçamento. Experimente uma das opções abaixo:',
    attachments: [
      {
        type: 'callout',
        variant: 'info',
        title: 'Escopo disponível nesta versão',
        text: 'Consultas de leitura sobre contas, saldos, dívidas, limites, transações por categoria/período/conta e simulação de orçamento de viagem.',
      },
    ],
    suggestions: DEFAULT_SUGGESTIONS,
    traceability: buildTraceability(
      {
        toolName: 'scope_guard',
        status: 'warning',
        summary: 'Pergunta fora do escopo da base Sandbox; nenhum dado inventado.',
        recoveryHint: 'Escolha uma das sugestões válidas sobre contas, saldos, transações ou viagem.',
        endpoints: ['Nenhuma consulta executada (fora do escopo suportado)'],
        period: fullPeriod,
        recordsAnalyzed: '0 registros inventados',
      },
      dataset
    ),
  };
}
