import { SANDBOX_DATASET } from '../data/sandboxDataset';
import { FinancialDataset } from '../types/finance';

export interface FinancialDataProvider {
  getDataset(): Promise<FinancialDataset>;
}

/**
 * Etapa 1: provedor local demonstrativo com os dados fictícios
 * capturados no ensaio da Plaid Sandbox (sem chaves no navegador).
 */
export class LocalSandboxProvider implements FinancialDataProvider {
  async getDataset(): Promise<FinancialDataset> {
    return SANDBOX_DATASET;
  }
}

/**
 * Etapa 2 (adaptador preparado): consome um backend próprio que guarda
 * PLAID_CLIENT_ID, PLAID_SECRET e PLAID_ACCESS_TOKEN apenas no servidor.
 */
export class PlaidBackendProvider implements FinancialDataProvider {
  private readonly endpointUrl: string;

  constructor(endpointUrl = '/api/plaid/summary') {
    this.endpointUrl = endpointUrl;
  }

  async getDataset(): Promise<FinancialDataset> {
    const response = await fetch(this.endpointUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(`Falha ao consultar backend Plaid (${response.status})`);
    }
    return (await response.json()) as FinancialDataset;
  }
}

export const defaultFinancialProvider: FinancialDataProvider =
  new LocalSandboxProvider();
