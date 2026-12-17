// Ferramentas que o assistente de IA pode chamar.
//
// A IA NUNCA faz contas: ela só entende a pergunta e escolhe os parâmetros.
// Quem calcula é o mesmo motor da tela (custoReal.ts), com as mesmas cotações
// que o usuário está vendo. Assim os números do chat batem com os do app.

import { cotacaoEm, tarifaDe, type Tarifas } from './casa';
import { FORMAS_PAGAMENTO, type CodigoMoeda, type FormaPagamento } from './config';
import { moedaConhecida } from './moedas';
import { arredondar, calcularCustoReal, quantoRende } from './custoReal';

export type Taxas = Record<CodigoMoeda, number>;
export type Spreads = Partial<Record<FormaPagamento, number>>;

/** Contexto que vem do app: cotações, moeda de casa e taxas configuradas pelo usuário. */
export interface Contexto {
  /** Cotações em reais por unidade (como vêm do servidor). */
  taxas: Taxas;
  spreads: Spreads;
  /** Moeda em que a pessoa vê os resultados. Padrão: BRL. */
  casa?: CodigoMoeda;
  /** Taxa de compra no exterior por forma (ignorada quando a casa é BRL, que usa IOF). */
  tarifas?: Partial<Tarifas>;
}

const FORMAS = Object.keys(FORMAS_PAGAMENTO) as FormaPagamento[];

// Definições no formato de "tools" da API da OpenAI (Chat Completions).
export const DEFINICOES_FERRAMENTAS = [
  {
    type: 'function',
    function: {
      name: 'calcular_custo_real',
      description:
        "Calculates what a purchase abroad really costs in the user's home currency, with local sales tax, the bank's " +
        'exchange spread and the card fee (IOF for Brazilians). Optionally compares with a price at home.',
      parameters: {
        type: 'object',
        properties: {
          preco: { type: 'number', description: 'Price on the tag, in the foreign currency.' },
          moeda: { type: 'string', description: 'ISO 4217 code of the price currency, uppercase. E.g. USD, EUR, JPY, CLP.' },
          imposto_local_pct: {
            type: 'number',
            description: 'Local sales tax NOT included in the tag, in %. E.g. 7 for Florida. Use 0 if none or already included (European VAT).'
          },
          forma_pagamento: { type: 'string', enum: FORMAS, description: 'credito (credit card), debito (debit card / multi-currency account) or especie (cash).' },
          spread_pct: { type: 'number', description: "Bank spread in %. Omit to use the user's setting." },
          preco_em_casa: { type: 'number', description: "Price of the same product back home, in the user's home currency, if they want to compare." }
        },
        required: ['preco', 'moeda', 'forma_pagamento'],
        additionalProperties: false
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'quanto_rende',
      description: "Calculates how much an amount in the user's home currency is worth in a foreign currency, after spread and card fee.",
      parameters: {
        type: 'object',
        properties: {
          valor: { type: 'number', description: "Amount in the user's home currency." },
          moeda: { type: 'string', description: 'ISO 4217 code of the foreign currency, uppercase. E.g. USD, EUR, JPY.' },
          forma_pagamento: { type: 'string', enum: FORMAS },
          spread_pct: { type: 'number', description: "Spread in %. Omit to use the user's setting." }
        },
        required: ['valor', 'moeda', 'forma_pagamento'],
        additionalProperties: false
      }
    }
  }
] as const;

/** Resultado de uma ferramenta, também exibido como cartão no chat. */
export type Calculo =
  | {
      tipo: 'custo_real';
      casa: CodigoMoeda;
      moeda: CodigoMoeda;
      preco: number;
      forma: FormaPagamento;
      cotacao: number;
      impostoLocal: number;
      spread: number;
      /** IOF (casa BRL) ou taxa de compra no exterior. */
      tarifa: number;
      parcelas: { base: number; impostoLocal: number; spread: number; iof: number };
      total: number;
      acrescimo: number;
      precoCasa?: number;
      diferenca?: number;
    }
  | {
      tipo: 'quanto_rende';
      casa: CodigoMoeda;
      moeda: CodigoMoeda;
      /** Valor na moeda de casa. */
      valorCasa: number;
      forma: FormaPagamento;
      cotacao: number;
      spread: number;
      tarifa: number;
      /** Quanto rende na moeda estrangeira. */
      valor: number;
    };

export class ErroFerramenta extends Error {}

function numero(valor: unknown, nome: string, { opcional = false } = {}): number | undefined {
  if (valor === undefined || valor === null) {
    if (opcional) return undefined;
    throw new ErroFerramenta(`Missing parameter ${nome}.`);
  }
  const n = Number(valor);
  if (!Number.isFinite(n) || n < 0) throw new ErroFerramenta(`${nome} must be a positive number.`);
  return n;
}

function moedaValida(valor: unknown, ctx: Contexto): { moeda: CodigoMoeda; cotacao: number } {
  const moeda = String(valor ?? '').trim().toUpperCase();
  if (!moedaConhecida(moeda)) {
    throw new ErroFerramenta(`Unsupported currency: ${valor}. Use an ISO 4217 code such as USD, EUR or JPY.`);
  }
  const cotacao = cotacaoEm(ctx.taxas, moeda, casaDe(ctx));
  if (!cotacao || !Number.isFinite(cotacao) || cotacao <= 0) {
    throw new ErroFerramenta(`No exchange rate available for ${moeda} right now.`);
  }
  return { moeda, cotacao };
}

function casaDe(ctx: Contexto): CodigoMoeda {
  return ctx.casa && (ctx.casa === 'BRL' || ctx.taxas[ctx.casa] > 0) ? ctx.casa : 'BRL';
}

function formaValida(valor: unknown): FormaPagamento {
  const forma = String(valor ?? '') as FormaPagamento;
  if (!(forma in FORMAS_PAGAMENTO)) throw new ErroFerramenta(`Invalid payment method: ${valor}.`);
  return forma;
}

function spreadDe(pct: number | undefined, forma: FormaPagamento, ctx: Contexto): number {
  if (pct !== undefined) {
    if (pct > 20) throw new ErroFerramenta('A spread above 20% looks like a mistake.');
    return pct / 100;
  }
  return ctx.spreads[forma] ?? FORMAS_PAGAMENTO[forma].spreadPadrao;
}

/** Executa uma ferramenta pedida pela IA. Lança ErroFerramenta se os parâmetros forem inválidos. */
export function executarFerramenta(nome: string, args: Record<string, unknown>, ctx: Contexto): Calculo {
  if (nome === 'calcular_custo_real') {
    const preco = numero(args.preco, 'preco')!;
    const { moeda, cotacao } = moedaValida(args.moeda, ctx);
    const forma = formaValida(args.forma_pagamento);
    const impostoPct = numero(args.imposto_local_pct, 'imposto_local_pct', { opcional: true }) ?? 0;
    if (impostoPct > 30) throw new ErroFerramenta('A local tax above 30% looks like a mistake.');
    const spread = spreadDe(numero(args.spread_pct, 'spread_pct', { opcional: true }), forma, ctx);
    const casa = casaDe(ctx);
    const tarifa = tarifaDe(casa, forma, ctx.tarifas);
    const precoCasa = numero(args.preco_em_casa, 'preco_em_casa', { opcional: true });

    const r = calcularCustoReal({ preco, cotacao, impostoLocal: impostoPct / 100, spread, iof: tarifa });
    return {
      tipo: 'custo_real',
      casa,
      moeda,
      preco,
      forma,
      cotacao,
      impostoLocal: impostoPct / 100,
      spread,
      tarifa,
      parcelas: r.parcelas,
      total: r.total,
      acrescimo: r.acrescimo,
      ...(precoCasa !== undefined && precoCasa > 0
        ? { precoCasa, diferenca: arredondar(precoCasa - r.total) }
        : {})
    };
  }

  if (nome === 'quanto_rende') {
    const valorCasa = numero(args.valor, 'valor')!;
    const { moeda, cotacao } = moedaValida(args.moeda, ctx);
    const forma = formaValida(args.forma_pagamento);
    const spread = spreadDe(numero(args.spread_pct, 'spread_pct', { opcional: true }), forma, ctx);
    const casa = casaDe(ctx);
    const tarifa = tarifaDe(casa, forma, ctx.tarifas);
    return {
      tipo: 'quanto_rende',
      casa,
      moeda,
      valorCasa,
      forma,
      cotacao,
      spread,
      tarifa,
      valor: quantoRende(valorCasa, cotacao, spread, tarifa)
    };
  }

  throw new ErroFerramenta(`Unknown tool: ${nome}.`);
}
