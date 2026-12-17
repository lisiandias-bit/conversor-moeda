import type { CodigoMoeda } from './config';

export type Taxas = Record<CodigoMoeda, number>;

export interface EstadoCotacoes {
  taxas: Taxas;
  atualizadoEm: string;
  /** De onde veio: servidor agora, cópia salva no aparelho ou valores de demonstração. */
  origem: 'online' | 'cache' | 'demo';
}

const CHAVE_LOCAL = 'cambio:cotacoes';

// Só usados em desenvolvimento local (npm run dev), quando a função não está disponível.
const TAXAS_DEMO: Taxas = {
  USD: 5.5, EUR: 6.4, GBP: 7.3, ARS: 0.0045, CAD: 3.95, CLP: 0.0058, UYU: 0.137, MXN: 0.3,
  JPY: 0.036, CHF: 6.9, PYG: 0.00069, AUD: 3.6, COP: 0.0013, PEN: 1.47, CNY: 0.76, THB: 0.16,
  ZAR: 0.3, AED: 1.5, TRY: 0.14, XOF: 0.0098, NZD: 3.2, KRW: 0.0039, INR: 0.064, BOB: 0.8
};

function lerLocal(): EstadoCotacoes | null {
  try {
    const salvo = localStorage.getItem(CHAVE_LOCAL);
    return salvo ? { ...JSON.parse(salvo), origem: 'cache' } : null;
  } catch {
    return null;
  }
}

/** Busca a cotação; sem rede, usa a última salva no aparelho (modo avião). */
export async function carregarCotacoes(): Promise<EstadoCotacoes> {
  try {
    const resposta = await fetch('/api/cotacoes');
    const dados = await resposta.json();
    if (!resposta.ok || dados.ok !== true) throw new Error(dados.erro ?? 'falha');
    const estado: EstadoCotacoes = { taxas: dados.taxas, atualizadoEm: dados.atualizadoEm, origem: 'online' };
    localStorage.setItem(CHAVE_LOCAL, JSON.stringify({ taxas: estado.taxas, atualizadoEm: estado.atualizadoEm }));
    return estado;
  } catch (falha) {
    const local = lerLocal();
    if (local) return local;
    if (import.meta.env.DEV) {
      return { taxas: TAXAS_DEMO, atualizadoEm: new Date().toISOString(), origem: 'demo' };
    }
    throw falha instanceof Error ? falha : new Error('Não foi possível obter a cotação.');
  }
}
