import { describe, expect, it } from 'vitest';
import { SANDBOX_DATASET } from '../data/sandboxDataset';
import {
  formatAmountWithConversion,
  formatCurrency,
  getDeclaredRateNote,
} from '../utils/formatters';
import {
  computeAccountBuckets,
  filterTransactions,
  processUserQuery,
  summarizeTransactions,
} from './financialEngine';

describe('Plaid Sandbox Dataset & Financial Engine', () => {
  it('contém exatamente 14 contas e separa corretamente saldos, dívidas e limites', () => {
    expect(SANDBOX_DATASET.accounts).toHaveLength(14);
    const buckets = computeAccountBuckets(SANDBOX_DATASET.accounts);

    expect(buckets.immediateCashAvailable).toBe(300.0); // 100 + 200
    expect(buckets.totalDepositoryAvailable).toBe(61569.0); // 100 + 200 + 43200 + 6009 + 12060
    expect(buckets.totalInvestments).toBe(23952.74); // 320.76 + 23631.98
    expect(buckets.totalCreditCardDebt).toBe(5430.0); // 410 + 5020
    expect(buckets.totalLoanDebt).toBe(158275.89); // 65262 + 56302.06 + 23211.33 + 13500.50
    expect(buckets.totalCreditLimitAvailable).toBe(52627.5); // 4980 + 47647.50
  });

  it('contém 48 transações confirmadas, 0 pendentes e totais exatos do guia', () => {
    expect(SANDBOX_DATASET.transactions).toHaveLength(48);
    const summary = summarizeTransactions(SANDBOX_DATASET.transactions);

    expect(summary.confirmedCount).toBe(48);
    expect(summary.pendingCount).toBe(0);
    expect(summary.confirmedOutflows).toBe(33448.38);
    expect(summary.confirmedInflows).toBe(1512.66);
  });

  it('fecha exatamente nas 8 categorias de saída e 6 transações da Uber (p. 22)', () => {
    const summary = summarizeTransactions(SANDBOX_DATASET.transactions);
    const byKey = new Map(summary.categories.map((c) => [c.key, c]));

    expect(byKey.get('TRANSFER_OUT')?.total).toBe(20550.0);
    expect(byKey.get('TRANSFER_OUT')?.count).toBe(6);

    expect(byKey.get('LOAN_PAYMENTS')?.total).toBe(6310.5);
    expect(byKey.get('LOAN_PAYMENTS')?.count).toBe(6);

    expect(byKey.get('FOOD_AND_DRINK')?.total).toBe(1548.99);
    expect(byKey.get('FOOD_AND_DRINK')?.count).toBe(9);

    expect(byKey.get('TRANSPORTATION')?.total).toBe(1535.19);
    expect(byKey.get('TRANSPORTATION')?.count).toBe(9);

    expect(byKey.get('RENT_AND_UTILITIES')?.total).toBe(1500.0);
    expect(byKey.get('RENT_AND_UTILITIES')?.count).toBe(3);

    expect(byKey.get('TRAVEL')?.total).toBe(1500.0);
    expect(byKey.get('TRAVEL')?.count).toBe(3);

    expect(byKey.get('GENERAL_MERCHANDISE')?.total).toBe(268.2);
    expect(byKey.get('GENERAL_MERCHANDISE')?.count).toBe(3);

    expect(byKey.get('PERSONAL_CARE')?.total).toBe(235.5);
    expect(byKey.get('PERSONAL_CARE')?.count).toBe(3);

    const uberTxs = filterTransactions(SANDBOX_DATASET.transactions, {
      searchTerm: 'uber',
    });
    const uberSummary = summarizeTransactions(uberTxs);
    expect(uberTxs).toHaveLength(6);
    expect(uberSummary.confirmedOutflows).toBe(35.19);
  });

  it('filtra por categoria, período e conta corretamente', () => {
    const response = processUserQuery(
      'Filtrar transações de alimentação em setembro na conta Credit Card',
      SANDBOX_DATASET
    );
    const txTable = response.attachments.find(
      (a) => a.type === 'transactions-table'
    );
    expect(txTable).toBeDefined();
    if (txTable && txTable.type === 'transactions-table') {
      expect(txTable.transactions).toHaveLength(2); // KFC (500.00) + Starbucks (215.40)
      expect(txTable.transactions.every((t) => t.accountName === 'Credit Card')).toBe(
        true
      );
    }
  });

  it('bloqueia operações bancárias de escrita', () => {
    const response = processUserQuery(
      'Transfira US$ 500,00 para comprar minha passagem agora',
      SANDBOX_DATASET
    );
    expect(response.content).toContain('somente leitura');
    expect(
      response.attachments.some((a) => a.type === 'callout' && a.variant === 'warning')
    ).toBe(true);
    expect(response.traceability.toolName).toBe('write_operation_guard');
    expect(response.traceability.status).toBe('warning');
    expect(response.traceability.recoveryHint).toBeTruthy();
  });

  it('trata perguntas fora do escopo sem inventar dados', () => {
    const response = processUserQuery(
      'Qual será a cotação do dólar amanhã?',
      SANDBOX_DATASET
    );
    expect(response.content).toContain('não inventar números');
    expect(response.suggestions.length).toBeGreaterThan(0);
    expect(response.traceability.toolName).toBe('scope_guard');
    expect(response.traceability.status).toBe('warning');
    expect(response.traceability.recoveryHint).toBeTruthy();
  });

  it('converte USD para BRL, EUR e GBP preservando o valor original', () => {
    expect(formatCurrency(100, 'BRL')).toBe('R$ 550,00');
    expect(formatCurrency(100, 'EUR')).toBe('€ 92,00');
    expect(formatCurrency(100, 'GBP')).toBe('£ 79,00');
    expect(formatCurrency(null, 'BRL')).toBe('Não informado');

    const usdOnly = formatAmountWithConversion(100, 'USD');
    expect(usdOnly).toEqual({ primary: 'US$ 100,00', converted: null });

    const brlConverted = formatAmountWithConversion(100, 'BRL');
    expect(brlConverted).toEqual({ primary: 'US$ 100,00', converted: '≈ R$ 550,00' });

    expect(getDeclaredRateNote('USD')).toBeNull();
    expect(getDeclaredRateNote('BRL')).toContain('1 USD = R$ 5,50');

    const chatResponse = processUserQuery(
      'Posso converter meus saldos para reais ou euro?',
      SANDBOX_DATASET
    );
    expect(chatResponse.content).toContain('taxas fixas declaradas');
    expect(chatResponse.traceability.toolName).toBe('currency_reference_converter');
    expect(chatResponse.traceability.status).toBe('success');
    expect(chatResponse.traceability.summary).toContain('BRL');
  });

  it('retorna gráfico + 5 últimas transações juntos e não repete a pergunta nas sugestões', () => {
    const summaryResp = processUserQuery('Resumir minhas movimentações', SANDBOX_DATASET);
    expect(summaryResp.attachments.some((a) => a.type === 'category-chart')).toBe(true);
    const summaryTable = summaryResp.attachments.find((a) => a.type === 'transactions-table');
    expect(summaryTable).toBeDefined();
    if (summaryTable && summaryTable.type === 'transactions-table') {
      expect(summaryTable.transactions).toHaveLength(5);
    }

    const recentResp = processUserQuery('Ver minhas últimas transações', SANDBOX_DATASET);
    expect(recentResp.attachments.some((a) => a.type === 'category-chart')).toBe(true);
    expect(recentResp.attachments.some((a) => a.type === 'transactions-table')).toBe(true);

    const balanceResp = processUserQuery('Consultar meus saldos', SANDBOX_DATASET);
    expect(balanceResp.suggestions).not.toContain('Consultar meus saldos');
  });

  it('simula múltiplos roteiros de viagem com destino e valor extraídos', () => {
    const barilocheResp = processUserQuery(
      'Simular viagem para Bariloche (US$ 950,00)',
      SANDBOX_DATASET
    );
    expect(barilocheResp.content).toContain('Bariloche');
    expect(barilocheResp.content).toContain('US$ 950,00');
    expect(barilocheResp.traceability.toolName).toBe('travel_budget_simulator');
    expect(barilocheResp.traceability.status).toBe('success');

    const tokyoResp = processUserQuery(
      'Simular viagem para Tóquio (US$ 4.200,00)',
      SANDBOX_DATASET
    );
    expect(tokyoResp.content).toContain('Tóquio');
    expect(tokyoResp.content).toContain('US$ 4.200,00');

    const recifeResp = processUserQuery(
      'Simular viagem para Recife (US$ 620,00)',
      SANDBOX_DATASET
    );
    expect(recifeResp.content).toContain('Recife');
    expect(recifeResp.content).toContain('US$ 620,00');

    const juazeiroResp = processUserQuery(
      'Simular viagem para Juazeiro do Norte (US$ 380,00)',
      SANDBOX_DATASET
    );
    expect(juazeiroResp.content).toContain('Juazeiro do Norte');
    expect(juazeiroResp.content).toContain('US$ 380,00');
  });
});
