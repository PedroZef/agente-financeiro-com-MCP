export type DisplayCurrency = 'USD' | 'BRL' | 'EUR' | 'GBP';

export interface CurrencyConfig {
  code: DisplayCurrency;
  label: string;
  symbol: string;
  rateFromUsd: number;
}

export const CURRENCY_CONFIG: Record<DisplayCurrency, CurrencyConfig> = {
  USD: {
    code: 'USD',
    label: 'Somente USD (original)',
    symbol: 'US$',
    rateFromUsd: 1,
  },
  BRL: {
    code: 'BRL',
    label: 'USD + Real (BRL)',
    symbol: 'R$',
    rateFromUsd: 5.5,
  },
  EUR: {
    code: 'EUR',
    label: 'USD + Euro (EUR)',
    symbol: '€',
    rateFromUsd: 0.92,
  },
  GBP: {
    code: 'GBP',
    label: 'USD + Libra (GBP)',
    symbol: '£',
    rateFromUsd: 0.79,
  },
};

export function roundCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatUSD(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'Não informado';
  }
  const formatted = new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(value));
  const sign = value < 0 ? '-' : '';
  return `${sign}US$ ${formatted}`;
}

export function formatCurrency(
  valueInUsd: number | null | undefined,
  currency: DisplayCurrency
): string {
  if (valueInUsd === null || valueInUsd === undefined || Number.isNaN(valueInUsd)) {
    return 'Não informado';
  }
  const config = CURRENCY_CONFIG[currency];
  const converted = roundCents(valueInUsd * config.rateFromUsd);
  const formatted = new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(converted));
  const sign = converted < 0 ? '-' : '';
  return `${sign}${config.symbol} ${formatted}`;
}

export function formatAmountWithConversion(
  valueInUsd: number | null | undefined,
  currency: DisplayCurrency
): { primary: string; converted: string | null } {
  const primary = formatUSD(valueInUsd);
  if (
    currency === 'USD' ||
    valueInUsd === null ||
    valueInUsd === undefined ||
    Number.isNaN(valueInUsd)
  ) {
    return { primary, converted: null };
  }
  return {
    primary,
    converted: `≈ ${formatCurrency(valueInUsd, currency)}`,
  };
}

export function getDeclaredRateNote(currency: DisplayCurrency): string | null {
  if (currency === 'USD') return null;
  const config = CURRENCY_CONFIG[currency];
  const rateFormatted = new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(config.rateFromUsd);
  return `Conversão declarada: 1 USD = ${config.symbol} ${rateFormatted} (taxa fixa ilustrativa, não é cotação em tempo real).`;
}

export function formatDateBR(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}
