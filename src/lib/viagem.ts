import type { FormaPagamento } from './config';

/** Uma compra guardada na viagem. Os valores na moeda de casa ficam congelados na cotação do momento. */
export interface Gasto {
  id: string;
  /** Moeda de casa em que total, base, imposto e taxas foram calculados. */
  casa: string;
  /** ISO 8601 */
  data: string;
  descricao: string | null;
  preco: number;
  moeda: string;
  forma: FormaPagamento;
  total: number;
  /** Câmbio comercial, sem nenhuma taxa. */
  base: number;
  imposto: number;
  /** Spread + IOF (ou taxa do cartão): o que foi só "custo de pagar em outra moeda". */
  taxas: number;
}

export interface ResumoViagem {
  quantidade: number;
  total: number;
  taxas: number;
  imposto: number;
  /** Total gasto em cada moeda, na moeda original. */
  porMoeda: { moeda: string; preco: number }[];
}

const CHAVE = 'cambio:viagem';

const centavos = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;

export function resumir(gastos: Gasto[]): ResumoViagem {
  const porMoeda = new Map<string, number>();
  let total = 0;
  let taxas = 0;
  let imposto = 0;
  for (const g of gastos) {
    total += g.total;
    taxas += g.taxas;
    imposto += g.imposto;
    porMoeda.set(g.moeda, (porMoeda.get(g.moeda) ?? 0) + g.preco);
  }
  return {
    quantidade: gastos.length,
    total: centavos(total),
    taxas: centavos(taxas),
    imposto: centavos(imposto),
    porMoeda: [...porMoeda.entries()].map(([moeda, preco]) => ({ moeda, preco: centavos(preco) })).sort((a, b) => b.preco - a.preco)
  };
}

export function lerGastos(): Gasto[] {
  try {
    const salvos = JSON.parse(localStorage.getItem(CHAVE) ?? '[]');
    if (!Array.isArray(salvos)) return [];
    return salvos
      .filter((g) => typeof g?.id === 'string' && Number.isFinite(g?.total))
      // Gastos de antes da moeda de casa existir foram todos em reais.
      .map((g) => ({ ...g, casa: typeof g.casa === 'string' ? g.casa : 'BRL' }));
  } catch {
    return [];
  }
}

export function salvarGastos(gastos: Gasto[]): void {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(gastos));
  } catch {
    // Sem espaço no aparelho: segue só na memória.
  }
}

export function novoId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
